// Backfills width, height and blurDataURL into GridFS metadata for uploads that
// predate image metadata (images.files documents without metadata.width).
//
// Usage (reads MONGODB_URI from the environment):
//   node --env-file=.env.local scripts/backfill-image-meta.mjs          # dry run, reports only
//   node --env-file=.env.local scripts/backfill-image-meta.mjs --write  # applies the updates
//
// Only the metadata.width / height / blurDataURL fields are $set; image bytes
// are never touched. Safe to re-run: files that already have a width are skipped.
import { GridFSBucket, MongoClient } from 'mongodb'
import sharp from 'sharp'

const write = process.argv.includes('--write')
const uri = process.env.MONGODB_URI
if (!uri) throw new Error('MONGODB_URI is not set')

const MAX_PIXELS = 40_000_000
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })

async function describe(buffer) {
    const info = await sharp(buffer, {
        animated: true,
        limitInputPixels: MAX_PIXELS,
    }).metadata()
    const oriented = info.autoOrient
    const width = oriented?.width ?? info.width ?? 0
    const height =
        (info.pages || 1) > 1
            ? info.pageHeight || info.height || 0
            : (oriented?.height ?? info.height ?? 0)
    let blurDataURL
    try {
        const blur = await sharp(buffer, { limitInputPixels: MAX_PIXELS })
            .autoOrient()
            .resize({ width: 16 })
            .webp({ quality: 40 })
            .toBuffer()
        blurDataURL = `data:image/webp;base64,${blur.toString('base64')}`
    } catch {
        // placeholder is optional
    }
    return { width, height, blurDataURL }
}

try {
    await client.connect()
    const db = client.db('dirmain')
    const files = db.collection('images.files')
    const bucket = new GridFSBucket(db, { bucketName: 'images' })
    const todo = await files
        .find({ 'metadata.width': { $exists: false } })
        .toArray()
    console.log(
        `${todo.length} file(s) without metadata (${write ? 'WRITE' : 'dry run'})`
    )

    let done = 0
    let failed = 0
    for (const file of todo) {
        try {
            const chunks = []
            for await (const chunk of bucket.openDownloadStream(file._id))
                chunks.push(chunk)
            const { width, height, blurDataURL } = await describe(
                Buffer.concat(chunks)
            )
            if (!width || !height) throw new Error('no dimensions')
            console.log(
                `${file._id} ${file.filename ?? ''} ${width}x${height} blur=${blurDataURL?.length ?? 0}B`
            )
            if (write) {
                await files.updateOne(
                    { _id: file._id },
                    {
                        $set: {
                            'metadata.width': width,
                            'metadata.height': height,
                            ...(blurDataURL
                                ? { 'metadata.blurDataURL': blurDataURL }
                                : {}),
                        },
                    }
                )
            }
            done++
        } catch (error) {
            failed++
            console.error(`${file._id} failed: ${error.message}`)
        }
    }
    console.log(
        `${write ? 'updated' : 'would update'} ${done}, failed ${failed}`
    )
} finally {
    await client.close()
}
