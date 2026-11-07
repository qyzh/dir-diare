import { tagsApi } from '@/lib/client/admin-api'
import type { Tag } from '@/lib/server/content/tags'
import type { AdminKind } from '../contentEditor'

export interface TagFormValues {
    name: string
    description: string
    icon: string
}

export const EMPTY_TAG: TagFormValues = { name: '', description: '', icon: '' }

const tagBody = (v: TagFormValues) => ({
    name: v.name.trim(),
    description: v.description.trim(),
    icon: v.icon,
})

export const tagAdmin: AdminKind<Tag, TagFormValues> = {
    noun: 'tag',
    label: 'Tags',
    paths: { list: '/x/tags', create: '/x/tags/create' },
    editPath: (id) => `/x/tags/edit/${encodeURIComponent(id)}`,
    api: tagsApi,
    keyOf: (tag) => tag._id,
    empty: EMPTY_TAG,
    toValues: (tag) => ({
        name: tag.name,
        description: tag.description ?? '',
        icon: tag.icon ?? '',
    }),
    toCreateBody: tagBody,
    toUpdateBody: tagBody,
    validate: (v) => (v.name.trim() ? undefined : 'Give the tag a name.'),
    createdMessage: (v) => `“${v.name.trim()}” created`,
    savedMessage: (v) => `“${v.name.trim()}” saved`,
}
