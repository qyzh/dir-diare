# Testing

## Test Strategy

**Pyramid:** Unit characterization tests at `src/lib/*` (pure + mocked seams) → integration via `AdminShell` client fetches is deferred until Phase 1 net holds. No E2E yet.

**Tooling:** `vitest` 4.x (globals, jsdom not needed — node env), `pnpm test` (`vitest run`), `pnpm test:watch` for loop. Config `vitest.config.ts` aliases `@ → ./src`. MongoDB seam is `src/lib/mongodb.ts` default export (`clientPromise`); it is mocked via `vi.mock('@/lib/mongodb')` — import seam (link seam via `next/cache` `unstable_cache` is mocked to identity: `vi.mock('next/cache', () => ({ unstable_cache: (fn) => fn }))`).

**What "green" gates:** Phase 1 suite `src/lib/posts.characterization.test.ts` (5 probes) must run `pnpm test` green before any later phase touches `lib/posts.ts` or `lib/db-helpers.ts`. `npx tsc --noEmit` + `pnpm build` remain co-gates.

## Safety Net Map
| Module | Pinned behaviors | Test files | Gaps |
|---|---|---|---|
| `src/lib/posts.ts` (`getPostBySlug`, `getAllPublishedPosts`, `getRelatedPosts`, `documentToObject`) | `getPostBySlug` returns doc when slug matches, `null` on miss; `getRelatedPosts` short-circuits on `undefined`/empty tags (no DB call) and otherwise queries `tags: { $in }` with `slug: { $ne: currentSlug }`, `status: published`, `limit: 3` sorted `publishedAt -1`; `getAllPublishedPosts` delegates to `getAllDocuments` with `status: published` filter sorted `publishedAt -1`; `documentToObject` stringifies `_id` | `src/lib/posts.characterization.test.ts` | `getRelatedPosts` projection (`slug title summary publishedAt author tags`) not asserted field-by-field; `getAllPublishedPosts` filter args asserted loosely via mock spy (next: assert exact `find` filter); `createPost`/`updatePost`/`deletePost` write paths not pinned (sprout candidates) |
| `src/lib/db-helpers.ts` (`documentToObject`, `getAllDocuments`, `getDocumentByField`) | `documentToObject` preserves fields and converts `ObjectId` to string `_id` | `src/lib/posts.characterization.test.ts` (via import) | Full `getAllDocuments` sort/filter mapping, `createDocument` timestamp branching, `updateDocumentByField` `delete(_id)` guard, `deleteDocumentByField` return boolean — in backlog |
| `src/lib/song.ts`, `src/lib/noteq.ts`, `src/lib/artpost.ts`, `src/lib/tags.ts` | New `unstable_cache` wrappers for `songs`/`noteqs`/`artposts`/`tags` reuse the same `getAllDocuments`/`getDocumentByField` seams — covered transitively by posts + Phase 5 boundary check | — | No direct pin yet; covered when starting module fans out to `lib/tags.ts` rename `noteQ` |

## Characterization Backlog
- [ ] `lib/db-helpers.ts` — `getDocumentByField` ObjectId coercion on `_id` string path (risk: medium, priority: next touch)
- [ ] `lib/db-helpers.ts` — `createDocument` timestamp branching (`publishedAt`/`updatedAt`) (risk: medium)
- [ ] `lib/posts.ts` — `createPost` default `status: draft` pin
- [ ] `lib/song.ts` / `src/lib/noteq.ts` — `getAllSongs`/`getNoteQ` sorted `date -1` / `_id -1` (note: `_id` sort is suspect per audit) — sprout candidate
- [ ] `src/app/(admin)/x/_components/useContentActions.ts` — `runAction`/`requestDelete`/`confirmDelete` branching and error-toast paths (requires `next/cache` + fetch mock — backlog)

## CI Gates
- [ ] `pnpm test` green on every commit touching `src/lib/*` (after Phase 1, add to pre-commit)
- [ ] `npx tsc --noEmit` green
- [ ] `pnpm build` green
