# Architecture

## Layer Map & Dependency Rule
Source dependencies must point inward: Entities → Use Cases → Interface Adapters → Frameworks/Drivers.

| Layer (circle) | Location in repo | Responsibility | Depends on (allowed inward) |
|---|---|---|---|
| **Entities** | `src/lib/posts.ts:14-36` `Post`/`PostCitation`/`RelatedPost`, `src/lib/song.ts:4-10` `Song`, `src/lib/artpost.ts:4-14` `ArtPost`, `src/lib/tags.ts:3-10` `Tag`, `src/lib/noteq.ts:4-10` `Note` | Enterprise-wide business rules, pure data shapes | Nothing |
| **Use Cases** | `src/lib/posts.ts:42-107` `getAllPublishedPosts`/`getPostBySlug`/`createPost`/`getRelatedPosts`, `src/lib/song.ts:12-28`, `src/lib/noteq.ts:12-28`, `src/lib/artpost.ts:16-25`, `src/lib/tags.ts:12-39` | Application-specific orchestration, filtering, limits | Entities only (ideal) |
| **Interface Adapters** | `src/lib/db-helpers.ts:6-182` `getDb`/`getAllDocuments`/`makeCrud`, `src/app/api/**` routes, `src/app/(public)/*` and `src/app/(admin)/*` pages, `src/components/*` | Gateway to MongoDB, HTTP translation, presentation | Use Cases (via interfaces) — DTOs cross boundary |
| **Frameworks & Drivers** | `next/cache` `unstable_cache`/`revalidateTag`, `mongodb` driver `MongoClient`/`ObjectId`, `next-auth`, `next/font`, `Vercel` | Details: web framework, DB driver, CDN | Nothing inward — they are plugins |

### Violations (Dependency Rule)

| Violation | Location | Framework detail leaking inward | Fix | Status |
|---|---|---|---|---|
| Use Cases import `unstable_cache` | `src/lib/posts.ts:11`, `src/lib/song.ts:1`, `src/lib/noteq.ts:1`, `src/lib/artpost.ts:1`, `src/lib/tags.ts:1` | Business-rule modules name `next/cache` — a framework | Introduce `PostRepository` / `SongRepository` interfaces owned by Use Cases; move `unstable_cache` wrapping to an adapter (`src/lib/adapters/cachedPosts.ts` or keep `revalidateTag` solely in API routes and `withCache` factory) | open — Phase 5 decision: keep lightweight `unstable_cache` in lib for now, but wrap behind `src/lib/ports.ts` interface on next touch; no heavy rewrite in this pass |
| Entities know `WithId<Document>` / `ObjectId` | `src/lib/posts.ts:12`, `src/lib/db-helpers.ts:2,8-9` | Persistence types (`mongodb`) appear in entity files | Map `WithId<Document>` → domain at adapter boundary (`documentToObject` already does; keep `Document` import only in `db-helpers.ts`, not in entity files) | open — keep `db-helpers.ts` as the only adapter that names `mongodb`; entity files already mostly avoid it |
| `src/lib/constants.ts` mixes domain + infra | `AUTHORIZED_USER`, `SITE_URL` together | Auth actor and site URL co-located | Split `src/lib/config/site.ts` vs `src/lib/domain/auth.ts` when a second actor appears | deferred — single actor today |
| API routes reach directly into `makeCrud` via `lib/*` | `src/app/api/posts/route.ts:3` etc. | No owned repository port — concrete `lib/posts` is the port today | Define `ports.ts` interfaces `PostRepository { getAllPublished(): Promise<Post[]>; ... }` and have `MongoPostRepository` implement; API depends on port, not concrete | open — log, do not extract until a second datastore or a test needs the seam (YAGNI at personal scale) |

**Dependency graph today (simplified):**
```
(all arrows point INWARD is correct — outward arrows are violations marked above)

Framework (next/cache, mongodb) ← Use Cases (lib/posts, lib/song…)   ← VIOLATION
Framework (next/cache) not used in api routes — correct: api → use case
Use Cases (lib/posts) → Entities (Post)                              — correct
Adapters (api/posts/route.ts, db-helpers.ts) → Use Cases (lib/posts) — correct
Pages (app/(public)/w/page.tsx, app/(admin)/x/*) → Use Cases          — correct
```

**Quick Diagnostic (7 rows → score = 3/7 ≈ 4/10 bands):**
- Can you test business rules without DB/framework? **No** — `getAllPublishedPosts` requires `next/cache` mock + `mongodb` mock (we did for Phase 1). Fix: repository interface.
- All deps point inward? **No** — `unstable_cache` violation.
- Can you swap DB without touching business logic? **Partially** — `makeCrud` isolates collection names, but entities still transitively via `db-helpers`.
- Use Cases independent of delivery? **Yes** — no HTTP objects in `lib/*`.
- Framework confined to outer circle? **No** — same `unstable_cache` leak.
- Component graph cycle-free? **Yes** — no cycles detected (`lib/*` has no cross-imports).
- Main wires dependencies? **Partially** — `src/lib/mongodb.ts` is a global singleton, not a composition root; API routes call `getDb()` directly.

**Current score: 4/10 (mid — core is testable with mocks, but outer details leak inward).** To reach 9/10: introduce `ports.ts` repository interfaces and move `unstable_cache` to the adapter edge; keep entities free of `mongodb` types.

## Decision Log
| Date | Decision | Alternatives considered | Rationale | Status |
|---|---|---|---|---|
| 2026-08-21 | Keep `unstable_cache` in `lib/*` for this pass; do not extract `ports.ts` yet | Extract `ports.ts` now (full DIP), or move cache to `src/app/api/*` only | Personal scale + Phase 1 net already mocks the seam; full interface extraction is reversible later and would be churn without a second datastore or a pure-domain test that justifies it (Phase 5 “how far to push” choice: boundary documented, not yet enforced) | logged |
| 2026-08-21 | `src/lib/db-helpers.ts` remains the single adapter that may name `mongodb`; entity files must not import `Document`/`ObjectId` directly | Spread `mongodb` imports into every lib file | Keeps the Dependency Rule violation surface to one file; `documentToObject` mapping stays at the boundary | logged |
| 2026-08-21 | No new service split — keep monolith `lib/*` as one component | Split `posts` vs `songs` vs `artposts` services | Single data model on one Mongo `dirmain` — splitting would be a distributed monolith (Phase 5 antipattern) | logged |

## System Context
*Deferred to Phase 8 — back-of-envelope QPS/storage and bottleneck naming.*

## Data & Storage Decisions
*Deferred to Phase 9 — isolation level and write-skew audit.*

## Bounded Contexts & Context Map
*Optional DDD — deferred (domain terms already consistent).*
