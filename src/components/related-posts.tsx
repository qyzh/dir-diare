import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import type { RelatedPost } from '@/lib/posts'
export default function RelatedPosts({ posts }: { posts: RelatedPost[] }) {
  if (posts.length === 0) return null

  return (
    <section className="border-y border-neutral-800 py-8 my-8">
      <h3 className="text-lg mb-4">Related Posts : </h3>
      <ul className="list-disc pl-5 space-y-2">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link
              href={`/w/${post.slug}`}
              className="flex justify-between items-baseline gap-4 text-neutral-400 hover:text-neutral-200 transition-colors duration-200"
            >
              <span className="truncate">{post.title}</span>
              <span className="flex-1 border-b border-dotted border-neutral-700 self-end min-w-4" aria-hidden="true" />
              <span className="shrink-0">{formatDate(post.publishedAt, false, 'short')}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
