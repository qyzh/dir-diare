'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useUnsavedChanges } from './useUnsavedChanges'

/**
 * State shared by every editor form: the values, whether they differ from
 * what was saved, and the save flow (busy, error, optional redirect). The
 * caller's `onSave` does the request and the toast, and throws on failure.
 */
export function useEditorForm<V extends object>(
    initial: V,
    onSave: (values: V) => Promise<void>,
    redirectAfterSave?: string
) {
    const router = useRouter()
    const [values, setValues] = useState<V>(initial)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const { dirty, markSaved } = useUnsavedChanges(values)

    const set = <K extends keyof V>(key: K, value: V[K]) =>
        setValues((v) => ({ ...v, [key]: value }))

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (saving) return
        setSaving(true)
        setError(null)
        const saved = values
        try {
            await onSave(saved)
            markSaved(saved)
            if (redirectAfterSave) router.push(redirectAfterSave)
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'An unknown error occurred'
            )
        } finally {
            setSaving(false)
        }
    }

    return { values, setValues, set, dirty, saving, error, handleSubmit }
}
