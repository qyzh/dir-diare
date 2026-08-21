# Improve Code Quality Plan

## Context

**Date started:** 2026-08-21
**Stack:** Next.js 16 App Router · React 19 · Tailwind 4 · MongoDB native driver (`dirmain` via `src/lib/db-helpers.ts`) · next-auth (GitHub OAuth) · Vercel Analytics/SpeedInsights
**Starting module (3-axis heuristic):** `src/lib/posts.ts` + admin mutations (`src/app/(admin)/x/posts/*`) — core domain + highest churn after admin redesign (`feature/admin-redesign` → `feature/design-update` as `f510a00`). Secondary: `src/lib/song.ts`, `src/lib/artpost.ts`, `src/lib/tags.ts` (aligned in `feature/cache-consistency`).
**Production status / load:** Personal blog — live with real Mongo data, personal scale (~<1k req/day). No payments/queues; low-traffic justification for skipping sizing phases.
**Outbound dependencies:** `api.unsplash.com` (gallery via `src/app/api/photos/route.ts`), MongoDB Atlas (`src/lib/mongodb.ts`), GitHub OAuth (`src/lib/constants.ts` `AUTHORIZED_USER`). No email/payments.
**Intake answers 1–7 confirmed 2026-08-21:** App is a personal journal/CMS (posts, notes, songs, art, tags); worst if breaks = drafts lost + public `/w` 500; no test runner today; how much journey now = Phases 1→3 + 5 + 7 light (defer 4,6; skip 8,9).

Performance diagnostic baseline (high-perf-browser score 6/10 on `feature/admin-redesign`): TTFB ✓ (ISR 3600/86400 + `unstable_cache` tags from `feature/cache-consistency`), CLS ✓, H2+/hashed+compression ✓, render-blocking ✓; LCP/INP at-risk on `src/components/post-renderer.tsx` → `mdx-components.tsx:121` `DitherShader` (`src/components/ui/dither-shader.tsx`) — per-pixel main-thread work before canvas paint. Vercel `/_next/image` via `remotePatterns: images.unsplash.com` avoids preconnect need.

**Naming direction confirmed:** Clarity over brevity — `SCREAMING_SNAKE_CASE` only for module-level constants (`NAV_ITEMS`, `AUTHORIZED_USER`), `PascalCase` for components/types, `camelCase` for functions/vars, booleans as predicates (`isLoading`, `hasTags`). One known violation: `noteQ` interface (`src/lib/noteq.ts:3`) — candidate `NoteQuote`/`Quote`.

## Phase Status
| Phase | Skill | Status | Artifact | Date |
|---|---|---|---|---|
| 1 — Build the safety net | working-with-legacy-code | done | TESTING.md + TECH-DEBT.md (GATE) | 2026-08-21 |
| 2 — Make the code readable | clean-code | done | TECH-DEBT.md | 2026-08-21 |
| 3 — Apply named refactorings | refactoring-patterns | done | TECH-DEBT.md | 2026-08-21 |
| 4 — Reduce complexity | software-design-philosophy | deferred: low ROI at current module count | TECH-DEBT.md | |
| 5 — Draw the architecture boundary | clean-architecture | done | ARCHITECTURE.md | 2026-08-21 |
| 6 — Lock in the habits | pragmatic-programmer | deferred: revisit after Phases 2–3 hold | TECH-DEBT.md | |
| 7 — Make it survive production | release-it | done | RELIABILITY.md | 2026-08-21 |
| 8 — Size for real load | system-design | skipped: personal scale <1k RPS | ARCHITECTURE.md + RELIABILITY.md | |
| 9 — Get the data layer right | ddia-systems | skipped: single MongoDB without replicas; write-skew audit deferred | ARCHITECTURE.md | |
| Optional — Domain language | domain-driven-design | skipped: domain terms already consistent (`Post`, `ArtPost`, `Song`, `Tag`) | ARCHITECTURE.md | |

Statuses: pending · in-progress · awaiting-evidence · done · deferred: <reason> · skipped: <reason>

## Key Decisions
| Date | Phase | Decision | Rationale |
|---|---|---|---|
| 2026-08-21 | Intake | Start at `lib/posts.ts` by 3-axis heuristic | Core domain + high churn |
| 2026-08-21 | Intake | Naming = clarity-first; module constants `SCREAMING_SNAKE`, components `PascalCase`, `camelCase` elsewhere | User consent; matches de facto style |
| 2026-08-21 | Intake | Scope = Phases 1→3 + 5 + 7 light; defer 4,6; skip 8,9 | Personal scale; LCP/INP are the only perf-critical paths |
| 2026-08-21 | 3 | Audit found 5 post-redesign smells (leaky `runAction` contract `.catch(()=>{})`, 3 edit-page `window.confirm` leftovers, dead `cancelRef`, Toaster timer leak, half-migrated form fields) + `noteQ` naming violation | Admin redesign self-audit on `feature/admin-redesign` |
| 2026-08-21 | 0 | Feedback tokens `danger/success/warning` + `accent-strong` added to `src/app/global.css` @theme; hardcoded hex→tokens | Keeps palette while enabling consistent feedback colors |
| 2026-08-21 | 1 | Safety net via import seam `src/lib/mongodb.ts` + link seam `next/cache` `unstable_cache→identity`; 5 characterization probes for `lib/posts.ts` green before any edit | Least-invasive seams; net gates all downstream phases |
| 2026-08-21 | 1 | No bugs silently fixed while characterizing; any future wrong value is pinned + ledgered | Change-algorithm discipline; callers may depend on quirk |
| 2026-08-21 | 2 | Applied clarity naming: `noteQ` → `Note`; adopted conventions (≤20 lines, ≤2 args, CQS, magic→constant, prettier gate) in `TECH-DEBT.md` | Phase 2 scope 1,2,3,5 from audit; score 5.8→target 8+ |
| 2026-08-21 | 2 | Fixed 5 audit smells: leaky `runAction` now fire-and-forget, 3 `window.confirm`→`ConfirmDialog`, dead `cancelRef` removed, Toaster unmount cleanup | Small high-signal fixes under net; remaining 3 smells deferred to Phase 3 |
| 2026-08-21 | 3 | Replace Magic Number with `MAX_RELATED_POSTS`/`SUMMARY_PREVIEW_LENGTH`; Extract Shared Hook `useSearchFilter` for 5 list pages (Duplicate Code) | Two structure-only refactorings, tests green between each; `MarkdownEditor` god + half-migrated forms remain ticketed |
| 2026-08-21 | 5 | Dependency Rule mapped: 4 violations logged in `ARCHITECTURE.md` Layer Map; no heavy rewrite — `unstable_cache` stays in `lib/*` behind logged `ports.ts` decision | Personal scale; framework leak is isolated, reversible, and mocked at the seam |
| 2026-08-21 | 7 | Timeouts added: Unsplash 5s AbortController + MongoDB 5s/5s/10s; deep health `/api/health` with mongo ping + unsplash HEAD; breaker/bulkhead deferred | Personal scale, single-author degrades gracefully; breaker staying-open is the alert, not opening |

## Next Actions
- [x] Phase 1 done — net green
- [x] Phase 2 done — clarity conventions adopted, 5 audit smells fixed
- [x] Phase 3 done — magic numbers + duplicated list filter refactored; `MarkdownEditor` god ticketed
- [x] Phase 5 done — boundary drawn (4/10 mid, 4 violations logged)
- [x] Phase 7 done — timeouts + deep health `/api/health` + deploy/release documented; breaker/bulkhead deferred (personal scale)
- [ ] Close tracker — all phases `done`/`skipped`/`deferred`; carry open Debt Ledger rows into `TECH-DEBT.md`
