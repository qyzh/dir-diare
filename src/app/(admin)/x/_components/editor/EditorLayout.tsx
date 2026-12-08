'use client'

import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type FormEvent,
    type ReactNode,
} from 'react'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import {
    ArrowLeft01Icon,
    Delete02Icon,
    SidebarRight01Icon,
} from '@hugeicons/core-free-icons'
import ConfirmDialog from '../ui/ConfirmDialog'

interface EditorLayoutProps {
    backHref: string
    backLabel: string
    /** Draft/published state shown in the top bar. Leave out for content with no status. */
    status?: 'draft' | 'published'
    /** True for a create screen that has not been saved yet. */
    isNew?: boolean
    dirty: boolean
    saving: boolean
    error?: string | null
    errorTitle?: string
    onSubmit: (e: FormEvent<HTMLFormElement>) => void
    /** Buttons for the top bar, right side (Cancel / Save). */
    actions: ReactNode
    /** The writing area. */
    children: ReactNode
    /** Details drawer content: status, tags, summary, dates. */
    drawer?: ReactNode
    drawerLabel?: string
    /** Edit screens: deletes the item (asks first). Handle toasts and navigation inside. */
    onDelete?: () => Promise<void>
    /** Names the item in the delete dialog, e.g. “post”. */
    deleteNoun?: string
    /** What the delete dialog calls this item, e.g. its title. */
    deleteName?: string
}

const DRAWER_KEY = 'admin:editor-details'

/**
 * The edit screen for every content type: writing takes the page, the
 * details live in a drawer on the right that you can close, and the top bar
 * always shows where the content stands (draft, unsaved) with the save
 * buttons. Ctrl/Cmd+S saves.
 */
export default function EditorLayout({
    backHref,
    backLabel,
    status,
    isNew = false,
    dirty,
    saving,
    error,
    errorTitle = 'Couldn’t save',
    onSubmit,
    actions,
    children,
    drawer,
    drawerLabel = 'Details',
    onDelete,
    deleteNoun = 'item',
    deleteName,
}: EditorLayoutProps) {
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const formRef = useRef<HTMLFormElement>(null)
    const barRef = useRef<HTMLDivElement>(null)
    const [drawerOpen, setDrawerOpen] = useState(true)

    // The top bar wraps onto more rows on narrow screens, so its height is
    // measured and shared as --editor-bar-h. Things that stick below it (the
    // Markdown editor's toolbar) read it for their `top`. Set on the form
    // directly so a resize never re-renders the editor.
    useLayoutEffect(() => {
        const form = formRef.current
        const bar = barRef.current
        if (!form || !bar) return
        const publish = () =>
            form.style.setProperty('--editor-bar-h', `${bar.offsetHeight}px`)
        publish()
        const observer = new ResizeObserver(publish)
        observer.observe(bar)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (localStorage.getItem(DRAWER_KEY) === 'closed') setDrawerOpen(false)
    }, [])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                e.preventDefault()
                formRef.current?.requestSubmit()
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    const toggleDrawer = () => {
        setDrawerOpen((open) => {
            localStorage.setItem(DRAWER_KEY, open ? 'closed' : 'open')
            return !open
        })
    }

    const confirmDelete = async () => {
        if (!onDelete || deleting) return
        setDeleting(true)
        try {
            await onDelete()
        } catch {
            // The page's onDelete reports the failure; keep the editor open.
        } finally {
            setDeleting(false)
            setConfirmOpen(false)
        }
    }

    const deleteButton = onDelete ? (
        <div className="border-t border-dashed border-line pt-5">
            <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex min-h-9 pointer-coarse:min-h-11 cursor-pointer items-center gap-2 text-sm text-text-dim transition-colors duration-150 hover:text-danger focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-danger/60"
            >
                <HugeiconsIcon icon={Delete02Icon} size={14} />
                Delete this {deleteNoun}
            </button>
        </div>
    ) : null

    const saveText = saving
        ? 'Saving…'
        : dirty
          ? 'Unsaved changes'
          : isNew
            ? 'Not saved yet'
            : 'All changes saved'

    return (
        <form
            ref={formRef}
            onSubmit={onSubmit}
            className="flex min-w-0 flex-1 flex-col"
        >
            <div
                ref={barRef}
                className="sticky top-0 z-30 flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line/60 bg-bg/95 px-4 py-2 backdrop-blur sm:px-6"
            >
                <div className="flex min-w-0 items-center gap-4">
                    <Link
                        href={backHref}
                        aria-label={`Back to ${backLabel}`}
                        className="inline-flex min-h-8 pointer-coarse:min-h-11 shrink-0 items-center gap-1 text-sm text-text-dim transition-colors duration-150 hover:text-accent"
                    >
                        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} />
                        {backLabel}
                    </Link>
                    <p
                        role="status"
                        className="flex min-w-0 items-center gap-2 truncate text-[13px] text-text-muted"
                    >
                        {status && (
                            <>
                                <span
                                    aria-hidden
                                    className={`h-2 w-2 shrink-0 rounded-full ${status === 'published' ? 'bg-success' : 'border border-text-muted'}`}
                                />
                                <span
                                    className={
                                        status === 'published'
                                            ? 'text-success-bright'
                                            : 'text-text-dim'
                                    }
                                >
                                    {status === 'published'
                                        ? 'Published'
                                        : 'Draft'}
                                </span>
                                <span aria-hidden>·</span>
                            </>
                        )}
                        <span className={dirty ? 'text-accent' : ''}>
                            {saveText}
                        </span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {actions}
                    {drawer && (
                        <button
                            type="button"
                            onClick={toggleDrawer}
                            aria-pressed={drawerOpen}
                            aria-label={`${drawerOpen ? 'Hide' : 'Show'} ${drawerLabel.toLowerCase()}`}
                            title={`${drawerOpen ? 'Hide' : 'Show'} ${drawerLabel.toLowerCase()}`}
                            className={`hidden h-9 pointer-coarse:h-11 w-9 pointer-coarse:w-11 cursor-pointer items-center justify-center border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent lg:inline-flex ${drawerOpen ? 'border-line bg-bg-card text-accent' : 'border-transparent text-text-dim hover:border-line hover:text-text-mid'}`}
                        >
                            <HugeiconsIcon
                                icon={SidebarRight01Icon}
                                size={16}
                            />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <div className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12">
                    <div className="mx-auto max-w-4xl space-y-6">
                        {error && (
                            <div
                                role="alert"
                                className="border border-danger-line bg-danger-bg px-4 py-3"
                            >
                                <p className="text-sm text-danger">
                                    {errorTitle}
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-text-main">
                                    {error}
                                </p>
                            </div>
                        )}
                        {children}
                        {!drawer && deleteButton}
                    </div>
                </div>

                {drawer && (
                    <aside
                        aria-label={drawerLabel}
                        className={`border-t border-line/60 bg-bg-header px-4 py-6 sm:px-8 lg:sticky lg:top-[52px] lg:h-[calc(100vh-52px)] lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0 lg:px-5 ${drawerOpen ? '' : 'lg:hidden'}`}
                    >
                        <div className="space-y-6">
                            {drawer}
                            {deleteButton}
                        </div>
                    </aside>
                )}
            </div>

            <ConfirmDialog
                open={confirmOpen}
                loading={deleting}
                title={`Delete this ${deleteNoun}?`}
                description={
                    <>
                        {deleteName ? `“${deleteName}” ` : 'It '}will be
                        permanently removed. This cannot be undone.
                    </>
                }
                onConfirm={() => void confirmDelete()}
                onCancel={() => !deleting && setConfirmOpen(false)}
            />
        </form>
    )
}

/** A labelled block inside the details drawer. */
export function DrawerField({
    label,
    htmlFor,
    hint,
    aside,
    children,
}: {
    label: string
    htmlFor?: string
    hint?: ReactNode
    /** Right-aligned note beside the label, e.g. a character count. */
    aside?: ReactNode
    children: ReactNode
}) {
    return (
        <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <label htmlFor={htmlFor} className="text-[13px] text-text-dim">
                    {label}
                </label>
                {aside}
            </div>
            {children}
            {hint && (
                <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
                    {hint}
                </p>
            )}
        </div>
    )
}
