'use client'

import { HugeiconsIcon } from '@hugeicons/react'
import { Tag01Icon } from '@hugeicons/core-free-icons'
import UKButton from '@/components/ui/ukbtn'
import { HUGEICONS_MAP } from '@/lib/icon-registry'
import EditorLayout, { DrawerField } from './EditorLayout'
import { inputClassName } from './formStyles'
import IconPicker from './IconPicker'
import { useEditorForm } from './useEditorForm'

export interface TagFormValues {
    name: string
    description: string
    icon: string
}

export const EMPTY_TAG: TagFormValues = { name: '', description: '', icon: '' }

function slugify(input: string) {
    return input
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .slice(0, 64)
}

interface TagFormProps {
    isNew?: boolean
    /** The saved slug, shown on an existing tag. */
    slug?: string
    initial: TagFormValues
    onSave: (values: TagFormValues) => Promise<void>
    onDelete?: () => Promise<void>
    redirectAfterSave?: string
}

/** A tag: its name in the middle, how it looks (icon, description) beside it. */
export default function TagForm({
    isNew = false,
    slug,
    initial,
    onSave,
    onDelete,
    redirectAfterSave,
}: TagFormProps) {
    const { values, set, dirty, saving, error, handleSubmit } = useEditorForm(
        initial,
        onSave,
        redirectAfterSave
    )
    const Icon = values.icon ? HUGEICONS_MAP[values.icon] : null
    const nextSlug = slugify(values.name)
    const renaming = !!slug && !!nextSlug && nextSlug !== slug

    return (
        <EditorLayout
            backHref="/x/tags"
            backLabel="Tags"
            isNew={isNew}
            dirty={dirty}
            saving={saving}
            error={error}
            errorTitle={isNew ? 'Couldn’t create tag' : 'Couldn’t save tag'}
            onSubmit={handleSubmit}
            onDelete={onDelete}
            deleteNoun="tag"
            deleteName={values.name}
            actions={
                <UKButton type="submit" variant="primary" disabled={saving}>
                    {saving ? 'Saving…' : 'Save tag'}
                </UKButton>
            }
            drawer={
                <>
                    <DrawerField
                        label="Description"
                        htmlFor="tag-description"
                        hint="Shown wherever the tag is introduced."
                    >
                        <textarea
                            id="tag-description"
                            rows={4}
                            value={values.description}
                            onChange={(e) => set('description', e.target.value)}
                            placeholder="What belongs under this tag"
                            className={`${inputClassName} resize-none`}
                        />
                    </DrawerField>
                    <IconPicker
                        selected={values.icon}
                        onChange={(icon) => set('icon', icon)}
                    />
                </>
            }
        >
            <div>
                <div className="flex items-center gap-4">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-line bg-bg-card text-accent">
                        <HugeiconsIcon icon={Icon ?? Tag01Icon} size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <label htmlFor="tag-name" className="sr-only">
                            Tag name
                        </label>
                        <input
                            id="tag-name"
                            type="text"
                            required
                            value={values.name}
                            onChange={(e) => set('name', e.target.value)}
                            placeholder="Tag name"
                            className="w-full border-0 border-b border-line bg-transparent px-0 pb-3 pt-1 font-serif text-[2rem] leading-none tracking-tight text-text-bright caret-accent transition-colors duration-200 placeholder:text-text-muted/50 focus:border-accent focus:outline-none md:text-[2.5rem]"
                        />
                    </div>
                </div>
                <p className="mt-3 text-sm text-text-dim">
                    Slug:{' '}
                    <span className={nextSlug || slug ? 'text-accent' : ''}>
                        {renaming
                            ? nextSlug
                            : slug || nextSlug || 'made from the name'}
                    </span>
                    {renaming && (
                        <span className="text-text-muted">
                            {' '}
                            (was {slug}, so the tag’s address changes)
                        </span>
                    )}
                </p>
            </div>
        </EditorLayout>
    )
}
