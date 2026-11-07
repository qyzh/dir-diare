'use client'

import { useEffect, useRef } from 'react'
import Button from '@/components/ui/button'
import { SUMMARY_PREVIEW_LENGTH } from '@/lib/shared/constants'
import { wordCount } from '@/lib/shared/text-stats'
import EditorLayout, { DrawerField } from '../editor/EditorLayout'
import { inputClassName } from '../ui/formStyles'
import ImageField from '../editor/ImageField'
import MarkdownEditor from '../editor/markdown/MarkdownEditor'
import { browserDrafts } from '../editor/markdown/draftStore'
import TagPicker from '../editor/TagPicker'
import { artPostAdmin, type ArtPostFormValues } from '../content/kinds/artPosts'
import { useEditorForm } from '../editor/useEditorForm'

function slugify(input: string) {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64)
}

interface ProjectFormProps {
    isNew?: boolean
    initial: ArtPostFormValues
    onSave: (values: ArtPostFormValues) => Promise<void>
    onDelete?: () => Promise<void>
}

/** A project page: title and write-up in the middle, links and cover beside them. */
export default function ProjectForm({
    isNew = false,
    initial,
    onSave,
    onDelete,
}: ProjectFormProps) {
    // A project's saved slug can change, so drafts follow the slug it opened with.
    const draftKey = `art-posts:${isNew ? 'new' : initial.slug}`
    const { values, setValues, set, dirty, saving, error, handleSubmit } =
        useEditorForm(initial, async (v) => {
            await onSave(v)
            browserDrafts.clear(draftKey, v.content)
        })
    const slugEditedRef = useRef(!isNew)
    const summaryEditedRef = useRef(!isNew)

    // A new project suggests its slug and summary until you write your own.
    useEffect(() => {
        if (!isNew) return
        setValues((v) => ({
            ...v,
            slug: slugEditedRef.current ? v.slug : slugify(v.title),
            summary: summaryEditedRef.current
                ? v.summary
                : v.content.slice(0, SUMMARY_PREVIEW_LENGTH),
        }))
    }, [isNew, values.title, values.content, setValues])

    const wc = wordCount(values.content)
    const summaryLen = values.summary.length

    return (
        <EditorLayout
            backHref={artPostAdmin.paths.list}
            backLabel={artPostAdmin.label}
            isNew={isNew}
            dirty={dirty}
            saving={saving}
            error={error}
            errorTitle={
                isNew ? 'Couldn’t create project' : 'Couldn’t save project'
            }
            onSubmit={handleSubmit}
            onDelete={onDelete}
            deleteNoun="project"
            deleteName={values.title}
            actions={
                <Button type="submit" variant="primary" disabled={saving}>
                    {saving ? 'Saving…' : 'Save project'}
                </Button>
            }
            drawer={
                <>
                    <DrawerField
                        label="Cover"
                        htmlFor="art-image"
                        hint="Shown on the project page and in lists."
                    >
                        <ImageField
                            id="art-image"
                            shape="wide"
                            value={values.image}
                            onChange={(url) => set('image', url)}
                            placeholder="/images/art/… or https://…"
                        />
                    </DrawerField>

                    <DrawerField
                        label="Live site"
                        htmlFor="art-live-url"
                        hint="Adds a visit button. Leave blank if it isn't online."
                    >
                        <input
                            id="art-live-url"
                            type="url"
                            value={values.liveUrl}
                            onChange={(e) => set('liveUrl', e.target.value)}
                            placeholder="https://…"
                            className={inputClassName}
                        />
                    </DrawerField>

                    <DrawerField
                        label="Source code"
                        htmlFor="art-repo-url"
                        hint="Adds a source button. Leave blank if it's private."
                    >
                        <input
                            id="art-repo-url"
                            type="url"
                            value={values.repoUrl}
                            onChange={(e) => set('repoUrl', e.target.value)}
                            placeholder="https://github.com/…"
                            className={inputClassName}
                        />
                    </DrawerField>

                    <DrawerField
                        label="Summary"
                        htmlFor="art-summary"
                        aside={
                            <span
                                className={`text-xs tabular-nums ${summaryLen > SUMMARY_PREVIEW_LENGTH ? 'text-danger' : 'text-text-muted'}`}
                            >
                                {summaryLen} / {SUMMARY_PREVIEW_LENGTH}
                            </span>
                        }
                        hint="Shown on cards and in previews."
                    >
                        <textarea
                            id="art-summary"
                            rows={3}
                            value={values.summary}
                            onChange={(e) => {
                                summaryEditedRef.current = true
                                set('summary', e.target.value)
                            }}
                            placeholder="A line or two about the project"
                            className={`${inputClassName} resize-none`}
                        />
                    </DrawerField>

                    <DrawerField label="Tags">
                        <TagPicker
                            hideLabel
                            selected={values.tags}
                            onChange={(tags) => set('tags', tags)}
                        />
                    </DrawerField>

                    <DrawerField
                        label="Slug"
                        htmlFor="art-slug"
                        hint={
                            isNew
                                ? 'Made from the title. Change it if you want a different address.'
                                : 'Changing this changes the project’s public address.'
                        }
                    >
                        <input
                            id="art-slug"
                            type="text"
                            required
                            value={values.slug}
                            onChange={(e) => {
                                slugEditedRef.current = true
                                set('slug', e.target.value)
                            }}
                            className={inputClassName}
                        />
                    </DrawerField>

                    <DrawerField label="Published on" htmlFor="art-published">
                        <input
                            id="art-published"
                            type="datetime-local"
                            value={values.publishedAt}
                            onChange={(e) => set('publishedAt', e.target.value)}
                            className={inputClassName}
                        />
                    </DrawerField>

                    {!isNew && (
                        <DrawerField
                            label="Last updated"
                            htmlFor="art-updated"
                            hint="Leave as is to stamp the current time on save."
                        >
                            <input
                                id="art-updated"
                                type="datetime-local"
                                value={values.updatedAt}
                                onChange={(e) =>
                                    set('updatedAt', e.target.value)
                                }
                                className={inputClassName}
                            />
                        </DrawerField>
                    )}
                </>
            }
        >
            <div>
                <label htmlFor="art-title" className="sr-only">
                    Title
                </label>
                <input
                    id="art-title"
                    type="text"
                    required
                    value={values.title}
                    onChange={(e) => set('title', e.target.value)}
                    placeholder="Project name"
                    className="w-full border-0 border-b border-line bg-transparent px-0 pb-3 pt-1 font-serif text-[2rem] leading-none tracking-tight text-text-bright caret-accent transition-colors duration-200 placeholder:text-text-muted/50 focus:border-accent focus:outline-none md:text-[2.5rem]"
                />
            </div>
            <div>
                <MarkdownEditor
                    draftKey={draftKey}
                    value={values.content}
                    onChange={(c) => set('content', c)}
                    rows={20}
                    placeholder="What it is, why you made it, how it works"
                />
                <p className="mt-2 text-xs tabular-nums text-text-muted">
                    {wc} words
                </p>
            </div>
        </EditorLayout>
    )
}
