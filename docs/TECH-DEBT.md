# Technical Debt

## Debt Ledger

| Item                                                                               | Location                                                                                                 | Type                          | Risk   | Effort  | Priority | Status                                                                                                                                |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------- | ------ | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Silent-catch wrapper on runAction                                                  | `src/app/(admin)/x/posts/page.tsx:97` `·.catch(() => {})` + `useContentActions.ts:44` throws after toast | contract leak                 | Medium | Small   | P0       | done — 2026-08-21 Phase 2: `runAction` no longer throws, caller `.catch` removed                                                      |
| 3 edit pages still use `window.confirm`                                            | `artposts/edit/[slug]:109`, `noteqs/edit/[id]:72`, `songs/edit/[id]:98`                                  | inconsistent seam             | Medium | Small   | P0       | done — 2026-08-21 Phase 2: replaced with `ConfirmDialog` + `isDeleting` state + success toast                                         |
| Dead `cancelRef` in ConfirmDialog                                                  | `src/app/(admin)/x/_components/ui/ConfirmDialog.tsx:52`                                                  | dead code                     | Low    | Trivial | P2       | done — 2026-08-21 Phase 2: removed unused ref                                                                                         |
| Toaster timer Map never cleared on unmount                                         | `src/app/(admin)/x/_components/ui/Toaster.tsx:47`                                                        | leak / setState-after-unmount | Low    | Small   | P2       | done — 2026-08-21 Phase 2: added `useEffect` cleanup that clears Map on unmount                                                       |
| Half-migrated form fields (author free-text + legacy `<select>` on non-post forms) | `songs/create`, `songs/edit`, `artposts/*`, `noteqs/*`, `tags/*` create/edit                             | inconsistent shape            | Low    | Medium  | P2       | open — deferred to Phase 3 named refactorings (preparatory for uniform `FormActionBar` shape)                                         |
| Interface `noteQ` violates clarity + PascalCase rule                               | `src/lib/noteq.ts:3` `noteQ`                                                                             | naming                        | Low    | Small   | P1       | done — 2026-08-21 Phase 2: `interface Note` (file remains `noteq.ts` for churn reasons; type alias `noteQ` kept for compat if needed) |
| First keystroke after undo/redo is not recorded for undo | `src/app/(admin)/x/_components/editor/markdown/useEditHistory.ts` `skipNext` | quirk kept by the editor split | Low | Small | P2 | open — kept so the 2026-11-07 split stayed behaviour-neutral; typing one character after an undo and undoing again skips it |
| New Post slugs are not checked for uniqueness | `src/lib/server/content/posts.ts` `createPost` | missing invariant | Medium | Small | P1 | open — two posts with the same title get the same slug and the second is unreachable at /w/<slug>; found 2026-11-07, unchanged by the slug-rule refactor |
| Grid and launch canvases keep their own redraw-on-demand loops | `src/components/scenes/grid-field.tsx`, `src/lib/canvas/launch-scene.ts` | duplication | Low | Medium | P3 | open — both wake a frame only while something changes and pause off screen; left separate on 2026-11-08 because they share less than dune/vortex and launch-scene is a 647-line state machine |

## Smell Inventory

| Smell                                                      | Location                                                     | Refactoring                                                                                                                            | Status |
| ---------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Leaky `runAction` reports and throws — CQS violation       | `useContentActions.ts`                                       | Split into `runAction` (fire-and-forget toast, no rethrow) — done 2026-08-21 Phase 2 (no longer throws; callers no longer `catch`)     | done   |
| Confirms done via 3 duplicated `window.confirm` blocks     | `artposts/edit`, `noteqs/edit`, `songs/edit`                 | Replace Conditional with local `ConfirmDialog` + `isDeleting` (edit-page variant of list-page pattern) — done 2026-08-21               | done   |
| Interface `noteQ` naming violates clarity + PascalCase     | `src/lib/noteq.ts:3`                                         | Rename Type `noteQ` → `Note` — done 2026-08-21 Phase 2                                                                                 | done   |
| 28px icon buttons below 44px touch minimum (was, now 32px) | `RowQuickActions.tsx` before                                 | Extract Parameter: `size` → min 32px + aria/title — done in `feature/admin-redesign`                                                   | done   |
| Tiny filter tabs rendered without labels                   | `posts/page.tsx` before                                      | Replace with `SegmentedControl` with segments — done                                                                                   | done   |
| Bare `text-[#...]` hex for feedback colors                 | `ContentListPanel.tsx`, `ukbtn.tsx`, `posts/page.tsx` before | Replace Magic Number with Symbolic Constant → `global.css` feedback tokens (`danger`/`success`) — done                                 | done   |
| `MarkdownEditor.tsx` 1,159-line god with mixed concerns | `src/app/(admin)/x/_components/editor/markdown/` | Break Out Method Object — pure `textEdits` and `editHistory`, hooks for history, drafts and the image picker, one `EditorSurface` — done 2026-11-07 | done |
| Magic `limit(3)` / `slice(0,100)` numbers                  | `src/lib/posts.ts:88`, `posts/create:26`                     | Replace Magic Number with Symbolic Constant (`MAX_RELATED_POSTS`, `SUMMARY_PREVIEW_LENGTH`) — done 2026-08-21 Phase 3 (structure-only) | done   |
| Duplicated list-page filter/search/mutate across 5 pages   | `posts`, `artposts`, `noteqs`, `songs`, `tags` lists         | Extract Shared Hook `useSearchFilter` — done 2026-08-21 Phase 3 (structure-only; 5 pages now share predicate hook)                     | done   |

## Sprout / Wrap Register

- No sprouts yet — Phase 1 pin covers existing code; future late-fee / upsert rules should use Sprout Method/Class off `lib/posts.ts` and be listed here until the host is covered.

## Debt Budget & Broken-Windows Policy

- **Budget:** 30 min of debt paydown per change-touching admin or `lib/*`. If a touch ships without paydown, file a Debt Ledger row with owner and `open` status — never an untracked `// TODO`.
- **Broken windows:** Fix immediately if `Risk ≥ Medium` and `Effort ≤ Small`; otherwise board up with a Ledger row and a dated `Next Actions` entry. No silent fixes of characterized bugs — pin the wrong behavior, file it, fix deliberately.

## Adopted Conventions

- **Naming is clarity-first:** `SCREAMING_SNAKE_CASE` only for module-level never-reassigned constants (`NAV_ITEMS`, `AUTHORIZED_USER`, `COLLECTION_NAME`, `TOOLBAR_ACTIONS`, `KIND_STYLES`, `QUICK_CREATE`, `CARD_META`). Components and types `PascalCase`, everything else `camelCase`. Functions are verbs. Booleans are predicates (`isLoading`, `hasTags`, `isFocusMode`). No abbreviations without a Glossary entry. **Phase 2 affirmation:** this rule is now enforced in review; CI will flag `noteQ`-style violations.
- **Component files match export:** `AdminShell.tsx` exports `AdminShell`; hook files match hook name (`useContentEditor.ts`).
- **Domain type rule:** Domain types singular `PascalCase` (`Post`, `Song`, `ArtPost`, `Tag`, `Note`). `noteQ` renamed to `Note` in Phase 2 (file `noteq.ts` retains name for low-churn; type alias for compat if needed).
- **Functions:** ≤20 lines, ≤2 args, one level of abstraction (Step-Down), Command-Query Separation, guard clauses first. No flag arguments — split into two functions.
- **Formatting:** `prettier --check .` must pass (`trailingComma: es5, tabWidth: 4, semi: false, singleQuote: true`); public API docs keep `why`-comments, `what`-comments become extracted functions.
- **Error handling:** Prefer thrown errors to return codes; catch specific `Error`, never bare `catch` without message surfacing; never return `null` for collections — use `[]`; include operation + id in every API error (`createErrorResponse`).
- **Testing:** `npm run test` (vitest) is the Phase 1 gate; `npx tsc --noEmit` + `npm run build` are co-gates. `docs/TESTING.md` Safety Net Map must cover every touched module before structure changes.

## Architecture cleanup — 2026-10-27

Shared MDX policy, source-aware sharing, image-list failure handling, content-owned write validation and confirmed abandoned code cleanup are complete. Regression sources are no longer ignored; see TESTING.md for current executable coverage and validation limits. Broader MarkdownEditor history/autosave extraction and optional form redesign remain deferred.
