'use client'

import AdminShell from '../../_components/shell/AdminShell'
import TagForm from '../../_components/forms/TagForm'
import { tagAdmin } from '../../_components/content/kinds/tags'
import { useContentCreator } from '../../_components/content/useContentCreator'

export default function CreateTagPage() {
    const creator = useContentCreator(tagAdmin)

    return (
        <AdminShell title="New tag" variant="editor">
            <TagForm isNew initial={creator.initial} onSave={creator.save} />
        </AdminShell>
    )
}
