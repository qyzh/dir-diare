import type { ArtPost } from '../server/content/art-posts'
import type { UploadedImage } from '../shared/image-formats'
import type { Note } from '../server/content/notes'
import type { Post } from '../server/content/posts'
import type { Song } from '../server/content/songs'
import type { Tag } from '../server/content/tags'

/**
 * Client-side interface to the admin write API. Every call throws an
 * `Error` whose message is the server's `error` text (validation, auth)
 * when it sends one, otherwise the call's fallback. Pages never inspect
 * status codes or response bodies themselves.
 */

async function failureMessage(response: Response, fallback: string) {
    try {
        const payload: unknown = await response.json()
        if (
            payload &&
            typeof payload === 'object' &&
            'error' in payload &&
            typeof payload.error === 'string' &&
            payload.error
        )
            return payload.error
    } catch {
        // Body was not JSON; use the fallback.
    }
    return fallback
}

async function send(
    url: string,
    init: RequestInit | undefined,
    fallback: string
) {
    const response = await fetch(url, init)
    if (!response.ok) throw new Error(await failureMessage(response, fallback))
    return response
}

const json = (method: 'POST' | 'PUT', body: unknown): RequestInit => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
})

function contentApi<T>(path: string, noun: string) {
    const item = (key: string) => `${path}/${encodeURIComponent(key)}`
    return {
        async list(): Promise<T[]> {
            const response = await send(
                path,
                undefined,
                `Failed to load ${noun}s`
            )
            return response.json()
        },
        async get(key: string): Promise<T> {
            const response = await send(
                item(key),
                undefined,
                `Failed to load ${noun}`
            )
            return response.json()
        },
        async create(body: unknown): Promise<void> {
            await send(path, json('POST', body), `Failed to create ${noun}`)
        },
        async update(
            key: string,
            body: unknown,
            failure?: string
        ): Promise<void> {
            await send(
                item(key),
                json('PUT', body),
                failure ?? `Failed to update ${noun}`
            )
        },
        async remove(key: string): Promise<void> {
            await send(
                item(key),
                { method: 'DELETE' },
                `Failed to delete ${noun}`
            )
        },
    }
}

/** The list/get/create/update/remove calls for one content kind. */
export type ContentApi<T> = ReturnType<typeof contentApi<T>>

export const postsApi = contentApi<Post>('/api/posts', 'post')
export const artPostsApi = contentApi<ArtPost>('/api/artposts', 'art post')
export const noteqsApi = contentApi<Note>('/api/noteqs', 'note')
export const songsApi = contentApi<Song>('/api/songs', 'song')
export const tagsApi = contentApi<Tag>('/api/tags', 'tag')

export async function uploadImageFile(file: File): Promise<UploadedImage> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await send(
        '/api/images',
        { method: 'POST', body: formData },
        'Failed to upload image'
    )
    return response.json()
}

export async function deleteImage(id: string): Promise<void> {
    await send(
        `/api/images/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
        'Failed to delete image'
    )
}
