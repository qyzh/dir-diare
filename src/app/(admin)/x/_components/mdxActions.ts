'use server'

import { serialize } from 'next-mdx-remote/serialize'
import type { MDXRemoteSerializeResult } from 'next-mdx-remote'
import { mdxOptions } from '@/lib/mdx'
import { requireAdminSession } from '@/lib/admin-auth'

export async function serializeMdx(
    source: string
): Promise<MDXRemoteSerializeResult> {
    await requireAdminSession()
    return serialize(source, { mdxOptions })
}
