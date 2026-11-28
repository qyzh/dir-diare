import { beforeEach, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { compileMDX } from 'next-mdx-remote/rsc'
import { MDXRemote } from 'next-mdx-remote'
import { serializeMdx } from '@/app/(admin)/x/_components/editor/mdxActions'
import { serverMdxOptions } from '@/lib/server/mdx-options'

const images = vi.hoisted(() => ({ meta: vi.fn() }))
vi.mock('@/lib/server/storage/images', () => ({ getImageMeta: images.meta }))

const auth = vi.hoisted(() => vi.fn())
vi.mock('@/lib/server/auth/admin-auth', () => ({ requireAdminSession: auth }))
beforeEach(() => {
    auth.mockReset().mockResolvedValue({ user: { githubId: 'admin' } })
    images.meta.mockReset().mockResolvedValue(null)
})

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
        options: { mdxOptions: serverMdxOptions },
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

it('keeps literal cite numbers and gives repeat cites their own ids', async () => {
    const source = `One.<Cite n={2} /> Two.<Cite n={2} /> Three.<Cite n="1" p={'p. 4'} />

<Cite n={someVariable} /> <Image width={1 + 1} />`
    const components = {
        Cite: (props: { n?: string; p?: string; occurrence?: string }) => (
            <a
                data-n={props.n}
                data-p={props.p}
                data-occurrence={props.occurrence}
            />
        ),
        Image: (props: { width?: string }) => <img data-width={props.width} />,
    }
    const published = await compileMDX({
        source,
        options: { mdxOptions: serverMdxOptions },
        components,
    })
    const html = renderToStaticMarkup(published.content)
    const preview = renderToStaticMarkup(
        <MDXRemote {...await serializeMdx(source)} components={components} />
    )
    expect(preview).toBe(html)
    expect(html).toContain('<a data-n="2" data-occurrence="1"></a>')
    expect(html).toContain('<a data-n="2" data-occurrence="2"></a>')
    expect(html).toContain(
        '<a data-n="1" data-p="p. 4" data-occurrence="1"></a>'
    )
    // Real expressions are still blocked; a cite without n counts as source 1.
    expect(html).toContain('<a data-occurrence="2"></a>')
    expect(html).toContain('<img/>')
})

it('stamps stored size and blur on upload images, identically in preview', async () => {
    const id = 'b'.repeat(24)
    images.meta.mockImplementation(async (found: string) =>
        found === id
            ? {
                  width: 800,
                  height: 600,
                  blurDataURL: 'data:image/webp;base64,QQ',
              }
            : null
    )
    const source = `![a cat](/api/images/${id})

<Image src="/api/images/${id}" alt="again" />

![old](/api/images/${'c'.repeat(24)})

![elsewhere](https://example.com/api/images/${id})`
    const seen: Record<string, unknown>[] = []
    const Probe = (props: Record<string, unknown>) => {
        seen.push(props)
        return <img alt={String(props.alt)} />
    }
    const components = { img: Probe, Image: Probe }
    const published = await compileMDX({
        source,
        options: { mdxOptions: serverMdxOptions },
        components,
    })
    const html = renderToStaticMarkup(published.content)
    const preview = renderToStaticMarkup(
        <MDXRemote {...await serializeMdx(source)} components={components} />
    )
    expect(preview).toBe(html)
    const byAlt = (alt: string) => seen.find((p) => p.alt === alt)!
    for (const alt of ['a cat', 'again']) {
        expect(byAlt(alt)).toMatchObject({
            naturalWidth: '800',
            naturalHeight: '600',
            blurDataURL: 'data:image/webp;base64,QQ',
        })
    }
    expect(byAlt('old')).not.toHaveProperty('naturalWidth')
    expect(byAlt('elsewhere')).not.toHaveProperty('naturalWidth')
})

it('passes image spans, captions and shortcut titles through with the stamps', async () => {
    const id = 'd'.repeat(24)
    images.meta.mockResolvedValue({
        width: 1200,
        height: 800,
        blurDataURL: 'data:image/webp;base64,QQ',
    })
    const source = `![md](/api/images/${id} "wide | cap")

<Image src="/api/images/${id}" alt="jsx" caption="c" span="full" />`
    const seen: Record<string, unknown>[] = []
    const Probe = (props: Record<string, unknown>) => {
        seen.push(props)
        return <img alt={String(props.alt)} />
    }
    const components = { img: Probe, Image: Probe }
    const published = await compileMDX({
        source,
        options: { mdxOptions: serverMdxOptions },
        components,
    })
    renderToStaticMarkup(published.content)
    const byAlt = (alt: string) => seen.find((p) => p.alt === alt)!
    expect(byAlt('md')).toMatchObject({
        title: 'wide | cap',
        naturalWidth: '1200',
        blurDataURL: 'data:image/webp;base64,QQ',
    })
    expect(byAlt('jsx')).toMatchObject({
        caption: 'c',
        span: 'full',
        naturalWidth: '1200',
        naturalHeight: '800',
    })

    // The editor preview compiles the same props.
    seen.length = 0
    renderToStaticMarkup(
        <MDXRemote {...await serializeMdx(source)} components={components} />
    )
    expect(byAlt('md')).toMatchObject({ title: 'wide | cap' })
    expect(byAlt('jsx')).toMatchObject({ caption: 'c', span: 'full' })
})
