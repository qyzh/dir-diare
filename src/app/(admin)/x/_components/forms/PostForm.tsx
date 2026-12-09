'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { File01Icon, Upload01Icon } from '@hugeicons/core-free-icons'
import Button from '@/components/ui/button'
import { SUMMARY_PREVIEW_LENGTH } from '@/lib/shared/constants'
import { toSlug } from '@/lib/shared/slug'
import { wordCount } from '@/lib/shared/text-stats'
import { normalizeCitations } from '@/lib/shared/citations'
import { downloadTextFile } from '@/lib/client/download-text'
import {
    postMarkdownFilename,
    postToMarkdown,
    type PostMarkdownSource,
} from '@/lib/shared/post-markdown'
import EditorLayout, { DrawerField } from '../editor/EditorLayout'
import { inputClassName } from '../ui/formStyles'
import MarkdownEditor from '../editor/markdown/MarkdownEditor'
import { browserDrafts } from '../editor/markdown/draftStore'
import SourcesSection from '../editor/SourcesSection'
import TagPicker from '../editor/TagPicker'
import SegmentedControl from '../ui/SegmentedControl'
import {
    postAdmin,
    type PostFormValues,
    type PostStatus,
} from '../content/kinds/posts'
import { useEditorForm } from '../editor/useEditorForm'

/** A datetime-local value as an ISO string; undefined when empty or invalid. */
function isoOrUndefined(local: string): string | undefined {
    if (!local) return undefined
    const date = new Date(local)
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

interface PostFormProps {
    /** Present when editing: the slug the post is saved under. */
    slug?: string
    initial: PostFormValues
    /** Saves the post. Throw to show the error; resolve when saved. */
    onSave: (values: PostFormValues) => Promise<void>
    /** Edit only: deletes the post. */
    onDelete?: () => Promise<void>
}

/**
 * Create and edit share this form: title and text in the middle, everything
 * else (status, tags, summary, dates) in the details drawer. Sources sit under the
 * text, with a pointer to them in the drawer.
 */
export default function PostForm({
    slug,
    initial,
    onSave,
    onDelete,
}: PostFormProps) {
    const isNew = !slug
    // A saved slug can change, so drafts follow the slug the editor opened with.
    const draftKey = `posts:${isNew ? 'new' : initial.slug}`
    const summaryEditedRef = useRef(!isNew)
    const titleRef = useRef<HTMLTextAreaElement>(null)
    const { values, setValues, set, dirty, saving, error, handleSubmit } =
        useEditorForm(initial, async (v) => {
            await onSave(v)
            browserDrafts.clear(draftKey, v.content)
        })

    // A new post suggests its summary from the opening text until you write one.
    useEffect(() => {
        if (!summaryEditedRef.current) {
            setValues((v) => ({
                ...v,
                summary: v.content.slice(0, SUMMARY_PREVIEW_LENGTH),
            }))
        }
    }, [values.content])

    // The title grows with its text so a long one wraps instead of clipping.
    useEffect(() => {
        const el = titleRef.current
        if (!el) return
        el.style.height = 'auto'
        el.style.height = `${el.scrollHeight}px`
    }, [values.title])

    const wc = wordCount(values.content)
    const readingTime = Math.max(1, Math.ceil(wc / 200))
    const summaryLen = values.summary.length

    const published = values.status === 'published'

    // Sources with something filled in; blank cards don't count.
    const sourceCount = normalizeCitations(values.citation).length
    // The drawer's pointer: bring the Sources section into view and put the
    // cursor in it (its first control is "Add source").
    const jumpToSources = () => {
        const section = document.getElementById('post-sources')
        if (!section) return
        const reduceMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        section.scrollIntoView({
            behavior: reduceMotion ? 'auto' : 'smooth',
            block: 'start',
        })
        section
            .querySelector<HTMLElement>('button, input, textarea')
            ?.focus({ preventScroll: true })
    }

    const titleSlug = toSlug(values.title)
    // The address a save would give the post; an untouched slug stays as saved.
    const address =
        !isNew && values.slug === slug
            ? slug
            : values.slug.trim()
              ? toSlug(values.slug)
              : titleSlug
    const slugMoved = !isNew && address !== slug

    // Downloads what is on screen, unsaved edits included.
    const downloadMarkdown = () => {
        const source: PostMarkdownSource = {
            title: values.title,
            slug: address,
            status: values.status,
            content: values.content,
            summary: values.summary,
            tags: values.tags,
            citation: values.citation,
            publishedAt: isoOrUndefined(values.publishedAt),
            updatedAt: isoOrUndefined(values.updatedAt),
        }
        downloadTextFile(postMarkdownFilename(source), postToMarkdown(source))
    }

    return (
        <EditorLayout
            backHref={postAdmin.paths.list}
            backLabel={postAdmin.label}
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
                    {!isNew && (
                        <Link
                            href={`/x/posts/preview/${slug}`}
                            target="_blank"
                            rel="noopener"
                            title="Opens the last saved version"
                            className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center justify-center whitespace-nowrap border border-line bg-bg-card px-4 font-mono text-[13px] text-text-main transition-colors duration-[var(--duration-fast)] hover:bg-bg-hover hover:text-text-bright focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg"
                        >
                            Preview
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={downloadMarkdown}
                        title="Downloads what's in the editor now, including unsaved changes"
                        className="inline-flex min-h-9 pointer-coarse:min-h-11 cursor-pointer items-center justify-center whitespace-nowrap border border-line bg-bg-card px-4 font-mono text-[13px] text-text-main transition-colors duration-[var(--duration-fast)] hover:bg-bg-hover hover:text-text-bright focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg"
                    >
                        <span>
                            Download
                            <span className="hidden sm:inline"> .md</span>
                        </span>
                    </button>
                    <Button
                        type="submit"
                        disabled={saving}
                        variant={published ? 'primary' : 'secondary'}
                        className="pointer-coarse:h-11"
                    >
                        {saving ? (
                            'Saving…'
                        ) : published ? (
                            isNew ? (
                                'Publish'
                            ) : (
                                <span>
                                    Save
                                    <span className="hidden sm:inline">
                                        {' '}
                                        and publish
                                    </span>
                                </span>
                            )
                        ) : (
                            'Save draft'
                        )}
                    </Button>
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
                        label="Slug"
                        htmlFor="post-slug"
                        aside={
                            <button
                                type="button"
                                disabled={
                                    !titleSlug || values.slug === titleSlug
                                }
                                onClick={() => set('slug', titleSlug)}
                                className="cursor-pointer text-xs text-text-muted underline-offset-2 transition-colors hover:text-text-main hover:underline disabled:cursor-default disabled:no-underline disabled:opacity-40"
                            >
                                From title
                            </button>
                        }
                        hint={
                            slugMoved ? (
                                <span className="text-danger">
                                    Saving moves the post to /w/{address}. /w/
                                    {slug} will stop working; there is no
                                    redirect.
                                </span>
                            ) : address ? (
                                `Address: /w/${address}`
                            ) : isNew ? (
                                'Leave empty to make it from the title.'
                            ) : (
                                'Use letters or digits.'
                            )
                        }
                    >
                        <input
                            id="post-slug"
                            type="text"
                            required={!isNew}
                            value={values.slug}
                            onChange={(e) => set('slug', e.target.value)}
                            // Show what the server will store. An untouched
                            // older slug is left as saved.
                            onBlur={(e) => {
                                const typed = e.target.value
                                const normalized = toSlug(typed)
                                if (
                                    typed !== slug &&
                                    normalized &&
                                    normalized !== typed
                                )
                                    set('slug', normalized)
                            }}
                            placeholder={titleSlug || 'made-from-the-title'}
                            spellCheck={false}
                            autoCapitalize="none"
                            autoComplete="off"
                            className={`${inputClassName} font-mono`}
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

                    <DrawerField label="Sources">
                        <div className="flex items-center justify-between gap-3 border border-line bg-bg px-3 py-2.5 text-[13px] text-text-main">
                            <span>
                                {sourceCount === 0
                                    ? 'None'
                                    : `${sourceCount} ${sourceCount === 1 ? 'source' : 'sources'}`}
                            </span>
                            <button
                                type="button"
                                onClick={jumpToSources}
                                className="cursor-pointer py-1.5 text-xs text-text-dim underline underline-offset-2 transition-colors hover:text-accent"
                            >
                                Edit below ↓
                            </button>
                        </div>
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
                <textarea
                    id="post-title"
                    ref={titleRef}
                    rows={1}
                    value={values.title}
                    onChange={(e) => set('title', e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') e.preventDefault()
                    }}
                    required
                    placeholder="An honest title"
                    className="block w-full resize-none overflow-hidden border-0 border-b border-line bg-transparent px-0 pb-3 pt-1 font-serif text-2xl leading-tight tracking-tight sm:text-[2rem] text-text-bright caret-accent transition-colors duration-200 placeholder:text-text-muted/50 focus:border-accent focus:outline-none md:text-[2.5rem]"
                />
                <p className="mt-2 text-xs text-text-muted">
                    {isNew
                        ? 'The web address is made from the title unless you set a slug in the details.'
                        : `The web address stays /w/${slug} unless you change the slug in the details.`}
                </p>
            </div>

            <div>
                <MarkdownEditor
                    draftKey={draftKey}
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

            <SourcesSection
                id="post-sources"
                value={values.citation}
                onChange={(c) => set('citation', c)}
            />
        </EditorLayout>
    )
}
