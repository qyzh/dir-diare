/**
 * Migrate `dirtags.icon` from legacy lucide/pixelart names → hugeicons free names.
 *
 * Usage:
 *   pnpm dlx tsx scripts/migrate-tag-icons.ts --dry-run   # preview
 *   pnpm dlx tsx scripts/migrate-tag-icons.ts               # execute
 *   MONGODB_URI=mongodb://... pnpm dlx tsx scripts/migrate-tag-icons.ts
 */

import { MongoClient } from 'mongodb'
import { LUCIDE_TO_HUGE, HUGEICONS_MAP } from '../src/lib/icon-registry'

const COLLECTION = 'dirtags'
const DRY_RUN = process.argv.includes('--dry-run')

async function main() {
    const uri = process.env.MONGODB_URI
    if (!uri) {
        console.error('Missing MONGODB_URI env var')
        process.exit(1)
    }
    const client = new MongoClient(uri)
    await client.connect()
    const db = client.db()
    const col = db.collection(COLLECTION)

    const docs = await col.find({}).toArray()
    console.log(`Found ${docs.length} tag documents in "${COLLECTION}"`)

    let updated = 0
    let skipped = 0
    let unmapped: string[] = []

    const bulk: any[] = []

    for (const doc of docs) {
        const icon: string | undefined = doc.icon
        if (!icon || !icon.trim()) {
            skipped++
            continue
        }
        const trimmed = icon.trim()
        // already a valid huge name
        if (HUGEICONS_MAP[trimmed]) {
            skipped++
            continue
        }
        const mapped = LUCIDE_TO_HUGE[trimmed]
        if (mapped && HUGEICONS_MAP[mapped]) {
            console.log(
                `  ${doc.name} (${doc._id}): "${trimmed}" → "${mapped}"`
            )
            if (!DRY_RUN) {
                bulk.push({
                    updateOne: {
                        filter: { _id: doc._id },
                        update: { $set: { icon: mapped } },
                    },
                })
            }
            updated++
        } else {
            console.warn(
                `  ⚠ unmapped icon "${trimmed}" on tag "${doc.name}" (${doc._id}) → fallback HashIcon`
            )
            unmapped.push(trimmed)
            if (!DRY_RUN) {
                bulk.push({
                    updateOne: {
                        filter: { _id: doc._id },
                        update: { $set: { icon: 'HashIcon' } },
                    },
                })
            }
            updated++
        }
    }

    if (bulk.length > 0 && !DRY_RUN) {
        const res = await col.bulkWrite(bulk)
        console.log(`\nBulk write result: ${res.modifiedCount} modified`)
    }

    if (DRY_RUN) {
        console.log(
            `\n[DRY RUN] Would update ${updated} docs, skip ${skipped}, unmapped ${unmapped.length}`
        )
        if (unmapped.length)
            console.log('Unmapped values:', [...new Set(unmapped)])
    } else {
        console.log(`\nDone. Updated ${updated}, skipped ${skipped}`)
        if (unmapped.length)
            console.log('Unmapped (now HashIcon):', [...new Set(unmapped)])
    }

    await client.close()
}

main().catch((e) => {
    console.error(e)
    process.exit(1)
})
