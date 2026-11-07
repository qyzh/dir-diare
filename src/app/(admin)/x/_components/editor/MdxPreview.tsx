'use client'

import { useEffect, useState } from 'react'
import { MDXRemote, type MDXRemoteSerializeResult } from 'next-mdx-remote'
import { useMDXComponents } from '../../../../../../mdx-components'
import { serializeMdx } from './mdxActions'

const DEBOUNCE_MS = 600

export default function MdxPreview({ source }: { source: string }) {
    const [mdxSource, setMdxSource] = useState<MDXRemoteSerializeResult | null>(
        null
    )
    const [error, setError] = useState<string | null>(null)
    const components = useMDXComponents()

    useEffect(() => {
        if (!source.trim()) {
            setMdxSource(null)
            setError(null)
            return
        }

        let active = true
        const timer = setTimeout(async () => {
            try {
                const result = await serializeMdx(source)
                if (!active) return
                setMdxSource(result)
                setError(null)
            } catch (err) {
                if (!active) return
                setError(
                    err instanceof Error ? err.message : 'MDX compile error'
                )
            }
        }, DEBOUNCE_MS)

        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [source])

    if (error) {
        return (
            <pre className="font-mono text-[11px] whitespace-pre-wrap text-danger">
                {error}
            </pre>
        )
    }

    if (!mdxSource) return null

    return <MDXRemote {...mdxSource} components={components} />
}
