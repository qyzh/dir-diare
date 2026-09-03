'use client'

import { useEffect, useRef, useState } from 'react'
import { MDXRemote, type MDXRemoteSerializeResult } from 'next-mdx-remote'
import { useMDXComponents } from '../../../../../mdx-components'
import { serializeMdx } from './mdxActions'

const DEBOUNCE_MS = 600

export default function MdxPreview({ source }: { source: string }) {
    const [mdxSource, setMdxSource] = useState<MDXRemoteSerializeResult | null>(
        null
    )
    const [error, setError] = useState<string | null>(null)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const components = useMDXComponents()

    useEffect(() => {
        if (!source.trim()) {
            setMdxSource(null)
            setError(null)
            return
        }

        if (timerRef.current) clearTimeout(timerRef.current)

        timerRef.current = setTimeout(async () => {
            try {
                const result = await serializeMdx(source)
                setMdxSource(result)
                setError(null)
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : 'MDX compile error'
                )
            }
        }, DEBOUNCE_MS)

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current)
        }
    }, [source])

    if (error) {
        return (
            <pre className="font-mono text-[11px] whitespace-pre-wrap text-[#c07070]">
                {error}
            </pre>
        )
    }

    if (!mdxSource) return null

    return <MDXRemote {...mdxSource} components={components} />
}
