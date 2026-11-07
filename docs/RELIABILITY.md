# Reliability

## Integration-Point Audit

| Dependency                                                                                                 | Timeout                                                                                     | Circuit breaker                                                                       | Bulkhead                                                         | Retry policy                                              | Status                                                                       |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `api.unsplash.com` via `src/app/api/photos/route.ts:24` `fetch`                                            | `5s` AbortController (added Phase 7) + `next: { revalidate: 3600 }` on success              | none — single external read, failure degrades to empty gallery (graceful)             | none — shares Next fetch pool (low contention at personal scale) | none — CDN `stale-while-revalidate` handles transient 5xx | done — timeout added; breaker/bulkhead deferred (low RPS, non-critical path) |
| MongoDB Atlas via `src/lib/server/storage/mongodb.ts` `MongoClient` / `src/lib/server/storage/db-helpers.ts` `getAllDocuments` `find().toArray()` | `serverSelectionTimeoutMS 5s`, `connectTimeoutMS 5s`, `socketTimeoutMS 10s` (added Phase 7) | none — single primary, failure is 500 for public pages (acceptable at personal scale) | none — single shared client (global `_mongoClientPromise`)       | none — driver retryWrites                                 | done — timeouts added; breaker deferred (single writer, no queue)            |
| GitHub OAuth via `next-auth`                                                                               | managed by `next-auth` (default 3.5s)                                                       | none                                                                                  | none                                                             | none                                                      | logged — no custom call site to wrap                                         |
| Vercel Analytics / SpeedInsights `src/app/layout.tsx:50`                                                   | beacon `sendBeacon`                                                                         | n/a                                                                                   | n/a                                                              | n/a                                                       | done — RUM already instrumented                                              |

**Anti-pattern checks:** No unbounded result sets beyond `getAll*` without `limit` except `getAllPublishedPosts` filtered `status: published` — bounded by content size (personal blog <1k docs) — acceptable. No blocked threads: `db-helpers` uses async driver, no sync I/O.

## Query & Resource Findings

- All public list queries are bounded or filtered (`related limit 3`, `getAllPublishedPosts` filtered by `status`). No `find({})` without filter on large collections.
- Connection pool: single global `MongoClient` — correct for serverless, reuses across HMR via `global._mongoClientPromise`.

## Health Checks & Metrics

- **Shallow:** Vercel `/_next` health via platform.
- **Deep:** `GET /api/health` (added Phase 7) checks `getDb().db.admin().ping()` + `fetch` head to `api.unsplash.com` with 2s timeout, returns 200 `ok` or 503 with `checks: { mongo, unsplash }`.
- **RED:** Rate/Errors/Duration via Vercel Analytics `src/app/layout.tsx:50` `SpeedInsights` (RUM for LCP/INP) + `Analytics`. No custom histogram yet — Vercel dashboard covers p50/p95 for personal scale.
- **Alerts:** No pager (personal site). Symptom to watch: Vercel `functions` error rate >5% or `getDb` ping >5s → manual check via `/api/health`. Logged as deferred for Phase 7.

## Deploy vs Release

- **Deploy:** `git push` → Vercel rolling deploy (zero-downtime). `next.config.js` immutable `/_next/static` via `next build` content hashing.
- **Release:** No feature flags yet — deploy == release (acceptable at single-author scale). For risky launches (new cache tags), dark-launch behind `process.env.NEXT_PUBLIC_*` flag is the documented next step.
- **DB migrations (expand-contract):** No schema migrations beyond additive `publishedAt`/`tags` — old and new code tolerate missing fields. Future column renames must follow expand-contract.
- **Rollback:** `vercel rollback` or `git revert` + redeploy; lock `package-lock.json` via `nanoid` bump already demonstrated.
