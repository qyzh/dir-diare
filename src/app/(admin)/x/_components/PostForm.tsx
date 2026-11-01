'use client'

import { useEffect, useRef } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { File01Icon, Upload01Icon } from '@hugeicons/core-free-icons'
import UKButton from '@/components/ui/ukbtn'
import { SUMMARY_PREVIEW_LENGTH } from '@/lib/constants'
import type { PostCitation } from '@/lib/posts'
import CitationEditor from './CitationEditor'
import EditorLayout, { DrawerField } from './EditorLayout'
import { inputClassName } from './formStyles'
import MarkdownEditor from './MarkdownEditor'
import TagPicker from './TagPicker'
import SegmentedControl from './ui/SegmentedControl'
import { useEditorForm } from './useEditorForm'

export type PostStatus = 'draft' | 'published'

export interface PostFormValues {
    title: string
    tags: string[]
    content: string
    summary: string
    status: PostStatus
    citation?: PostCitation | PostCitation[]
    /** datetime-local strings; only edited on existing posts. */
    publishedAt: string
    updatedAt: string
}

export const EMPTY_POST: PostFormValues = {
    title: '',
    tags: [],
    content: '',
    summary: '',
    status: 'draft',
    citation: undefined,
    publishedAt: '',
    updatedAt: '',
}

interface PostFormProps {
    /** Present when editing; the slug is fixed once a post exists. */
    slug?: string
    initial: PostFormValues
    /** Saves the post. Throw to show the error; resolve when saved. */
    onSave: (values: PostFormValues) => Promise<void>
    /** Edit only: deletes the post. */
    onDelete?: () => Promise<void>
    /** Stay on the page after saving (edit) or leave it (create). */
    redirectAfterSave?: string
}

function wordCount(text: string) {
    return text.trim() ? text.trim().split(/\s+/).length : 0
}

/**
 * Create and edit share this form: title and text in the middle, everything
 * else (status, tags, summary, dates, reference) in the details drawer.
 */
export default function PostForm({
    slug,
    initial,
    onSave,
    onDelete,
    redirectAfterSave,
}: PostFormProps) {
    const isNew = !slug
    const summaryEditedRef = useRef(!isNew)
    const { values, setValues, set, dirty, saving, error, handleSubmit } =
        useEditorForm(initial, onSave, redirectAfterSave)

    // A new post suggests its summary from the opening text until you write one.
    useEffect(() => {
        if (!summaryEditedRef.current) {
            setValues((v) => ({
                ...v,
                summary: v.content.slice(0, SUMMARY_PREVIEW_LENGTH),
            }))
        }
    }, [values.content])

    const wc = wordCount(values.content)
    const readingTime = Math.max(1, Math.ceil(wc / 200))
    const summaryLen = values.summary.length

    const published = values.status === 'published'

    return (
        <EditorLayout
            backHref="/x/posts"
            backLabel="Posts"
            status={values.status}
            isNew={isNew}
            dirty={dirty}
            saving={saving}
            error={error}
            errorTitle={isNew ? 'Couldn’t create post' : 'Couldn’t save post'}
            onSubmit={handleSubmit}
            onDelete={onDelete}
            deleteNoun="post"
            deleteName={values.title}
            actions={
                <>
                    <UKButton
                        type="submit"
                        disabled={saving}
                        variant={published ? 'primary' : 'secondary'}
                    >
                        {saving
                            ? 'Saving…'
                            : published
                              ? isNew
                                  ? 'Publish'
                                  : 'Save and publish'
                              : 'Save draft'}
                    </UKButton>
                </>
            }
            drawer={
                <>
                    <DrawerField label="Status">
                        <SegmentedControl<PostStatus>
                            ariaLabel="Post status"
                            options={[
                                {
                                    value: 'draft',
                                    label: 'Draft',
                                    activeTone: 'neutral',
                                    icon: (
                                        <HugeiconsIcon
                                            icon={File01Icon}
                                            size={12}
                                        />
                                    ),
                                },
                                {
                                    value: 'published',
                                    label: 'Published',
                                    activeTone: 'success',
                                    icon: (
                                        <HugeiconsIcon
                                            icon={Upload01Icon}
                                            size={12}
                                        />
                                    ),
                                },
                            ]}
                            value={values.status}
                            onChange={(s) => set('status', s)}
                        />
                        <p className="mt-2 text-xs leading-relaxed text-text-muted">
                            {published
                                ? 'Live on the site. Changes go public when you save.'
                                : 'Only you can see it until you publish.'}
                        </p>
                    </DrawerField>

                    <DrawerField label="Tags">
                        <TagPicker
                            hideLabel
                            selected={values.tags}
                            onChange={(tags) => set('tags', tags)}
                        />
                    </DrawerField>

                    <DrawerField
                        label="Summary"
                        htmlFor="post-summary"
                        aside={
                            <span
                                className={`text-xs tabular-nums ${summaryLen > SUMMARY_PREVIEW_LENGTH ? 'text-danger' : 'text-text-muted'}`}
                            >
                                {summaryLen} / {SUMMARY_PREVIEW_LENGTH}
                            </span>
                        }
                        hint="Shown on cards, in previews and in search."
                    >
                        <textarea
                            id="post-summary"
                            rows={4}
                            value={values.summary}
                            onChange={(e) => {
                                summaryEditedRef.current = true
                                set('summary', e.target.value)
                            }}
                            className={`${inputClassName} resize-none`}
                            placeholder="A line or two about the post"
                        />
                    </DrawerField>

                    <DrawerField label="Reference">
                        <CitationEditor
                            value={values.citation}
                            onChange={(c) => set('citation', c)}
                        />
                    </DrawerField>

                    {!isNew && (
                        <>
                            <DrawerField
                                label="Published on"
                                htmlFor="post-published-at"
                            >
                                <input
                                    id="post-published-at"
                                    type="datetime-local"
                                    value={values.publishedAt}
                                    onChange={(e) =>
                                        set('publishedAt', e.target.value)
                                    }
                                    className={inputClassName}
                                />
                            </DrawerField>
                            <DrawerField
                                label="Last updated"
                                htmlFor="post-updated-at"
                                hint="Leave as is to stamp the current time on save."
                            >
                                <input
                                    id="post-updated-at"
                                    type="datetime-local"
                                    value={values.updatedAt}
                                    onChange={(e) =>
                                        set('updatedAt', e.target.value)
                                    }
                                    className={inputClassName}
                                />
                            </DrawerField>
                        </>
                    )}
                </>
            }
        >
            <div>
                <label htmlFor="post-title" className="sr-only">
                    Title
                </label>
                <input
                    id="post-title"
                    type="text"
                    value={values.title}
                    onChange={(e) => set('title', e.target.value)}
                    required
                    placeholder="An honest title"
                    className="w-full border-0 border-b border-line bg-transparent px-0 pb-3 pt-1 font-serif text-[2rem] leading-none tracking-tight text-text-bright caret-accent transition-colors duration-200 placeholder:text-text-muted/50 focus:border-accent focus:outline-none md:text-[2.5rem]"
                />
                <p className="mt-2 text-xs text-text-muted">
                    {isNew
                        ? 'The web address is made from the title when you save.'
                        : `The web address stays /w/${slug}, even if you rename the post.`}
                </p>
            </div>

            <div>
                <MarkdownEditor
                    value={values.content}
                    onChange={(c) => set('content', c)}
                    rows={22}
                    placeholder={
                        'Write your story…\n\nSelect text, then pick a toolbar button to wrap it as a callout, quote, mark or citation.'
                    }
                />
                <p className="mt-2 text-xs tabular-nums text-text-muted">
                    {wc} words · {values.content.length} characters · about{' '}
                    {readingTime} min read
                </p>
            </div>
        </EditorLayout>
    )
}
