import { beforeEach, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { compileMDX } from 'next-mdx-remote/rsc'
import { MDXRemote } from 'next-mdx-remote'
import { serializeMdx } from '@/app/(admin)/x/_components/editor/mdxActions'
import { mdxOptions } from './mdx'

const auth = vi.hoisted(() => vi.fn())
vi.mock('@/lib/server/auth/admin-auth', () => ({ requireAdminSession: auth }))
beforeEach(() =>
    auth.mockReset().mockResolvedValue({ user: { githubId: 'admin' } })
)

it('renders the same syntax through publication and editor-preview adapters', async () => {
    const source = `---
internal: hidden
---

## A heading

"Hello" and it's fine.

| A | B |
| - | - |
| X | Y |

<mark>Marked</mark>

<Annotation note="memo">Annotated</Annotation>`
    const components = {
        Mark: ({ children }: { children?: React.ReactNode }) => (
            <mark data-custom="true">{children}</mark>
        ),
        Annotation: ({
            note,
            children,
        }: {
            note?: string
            children?: React.ReactNode
        }) => <span data-note={note}>{children}</span>,
    }
    const published = await compileMDX({
        source,
        options: { mdxOptions },
        components,
    })
    const serialized = await serializeMdx(source)
    const preview = renderToStaticMarkup(
        <MDXRemote {...serialized} components={components} />
    )
    expect(preview).toBe(renderToStaticMarkup(published.content))
    expect(preview).toContain('id="a-heading"')
    expect(preview).toContain('href="#a-heading"')
    expect(preview).toContain('<table>')
    expect(preview).toContain('“Hello”')
    expect(preview).toContain('data-custom="true"')
    expect(preview).toContain('data-note="memo"')
    expect(preview).not.toContain('internal: hidden')
    expect(auth).toHaveBeenCalledOnce()
})

it('checks admin access before compiling an editor preview', async () => {
    auth.mockRejectedValueOnce(new Error('Unauthorized'))
    await expect(serializeMdx('<broken')).rejects.toThrow('Unauthorized')
})
