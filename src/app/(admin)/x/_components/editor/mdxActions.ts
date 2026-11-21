'use server'

import { serialize } from 'next-mdx-remote/serialize'
import type { MDXRemoteSerializeResult } from 'next-mdx-remote'
import { serverMdxOptions } from '@/lib/server/mdx-options'
import { requireAdminSession } from '@/lib/server/auth/admin-auth'

export async function serializeMdx(
    source: string
): Promise<MDXRemoteSerializeResult> {
    await requireAdminSession()
    return serialize(source, { mdxOptions: serverMdxOptions })
}
