# Technical Debt

## Debt Ledger
| Item | Location | Type | Risk | Effort | Priority | Status |
|---|---|---|---|---|---|---|
| Silent-catch wrapper on runAction | `src/app/(admin)/x/posts/page.tsx:97` `·.catch(() => {})` + `useContentActions.ts:44` throws after toast | contract leak | Medium | Small | P0 | open |
| 3 edit pages still use `window.confirm` | `artposts/edit/[slug]:109`, `noteqs/edit/[id]:72`, `songs/edit/[id]:98` | inconsistent seam | Medium | Small | P0 | open |
| Dead `cancelRef` in ConfirmDialog | `src/app/(admin)/x/_components/ui/ConfirmDialog.tsx:52` | dead code | Low | Trivial | P2 | open |
| Toaster timer Map never cleared on unmount | `src/app/(admin)/x/_components/ui/Toaster.tsx:47` | leak / setState-after-unmount | Low | Small | P2 | open |
| Half-migrated form fields (author free-text + legacy `<select>` on non-post forms) | `songs/create`, `songs/edit`, `artposts/*`, `noteqs/*`, `tags/*` create/edit | inconsistent shape | Low | Medium | P2 | open |
| Interface `noteQ` violates clarity + PascalCase rule | `src/lib/noteq.ts:3` `noteQ` | naming | Low | Small | P1 | open |

## Smell Inventory
| Smell | Location | Refactoring | Status |
|---|---|---|---|
| Leaky `runAction` reports and throws — CQS violation | `useContentActions.ts` | Split into `runAction` (fire-and-forget toast, no rethrow) or return `Result` — callers stop swallowing | open |
| Confirms done via 3 duplicated `window.confirm` blocks | `artposts/edit`, `noteqs/edit`, `songs/edit` | Replace Conditional with `useContentActions.requestDelete` + `ConfirmDialog` (as done on list pages) | open |
| 28px icon buttons below 44px touch minimum (was, now 32px) | `RowQuickActions.tsx` before | Extract Parameter: `size` → min 32px + aria/title — done in `feature/admin-redesign` | done |
| Tiny filter tabs rendered without labels | `posts/page.tsx` before | Replace with `SegmentedControl` with segments — done | done |
| Bare `text-[#...]` hex for feedback colors | `ContentListPanel.tsx`, `ukbtn.tsx`, `posts/page.tsx` before | Replace Magic Number with Symbolic Constant → `global.css` feedback tokens (`danger`/`success`) — done | done |

## Sprout / Wrap Register
- No sprouts yet — Phase 1 pin covers existing code; future late-fee / upsert rules should use Sprout Method/Class off `lib/posts.ts` and be listed here until the host is covered.

## Debt Budget & Broken-Windows Policy
- **Budget:** 30 min of debt paydown per change-touching admin or `lib/*`. If a touch ships without paydown, file a Debt Ledger row with owner and `open` status — never an untracked `// TODO`.
- **Broken windows:** Fix immediately if `Risk ≥ Medium` and `Effort ≤ Small`; otherwise board up with a Ledger row and a dated `Next Actions` entry. No silent fixes of characterized bugs — pin the wrong behavior, file it, fix deliberately.

## Adopted Conventions
- **Naming is clarity-first:** `SCREAMING_SNAKE_CASE` only for module-level never-reassigned constants (`NAV_ITEMS`, `AUTHORIZED_USER`, `COLLECTION_NAME`, `TOOLBAR_ACTIONS`, `KIND_STYLES`, `QUICK_CREATE`, `CARD_META`). Components and types `PascalCase`, everything else `camelCase`. Functions are verbs. Booleans are predicates (`isLoading`, `hasTags`, `isFocusMode`). No abbreviations without a Glossary entry.
- **Component files match export:** `AdminShell.tsx` exports `AdminShell`; hook files match hook name (`useAdminData.ts`).
- **Domain type rule:** Domain types singular `PascalCase` (`Post`, `Song`, `ArtPost`, `Tag`). Known violation: `noteQ` → target `Note`/`Quote` (tracked in Ledger).
- **Error handling (pre-adopted, to affirm in Phase 2):** Prefer thrown errors to return codes; catch specific `Error`, never bare `catch` without message surfacing; never return `null` for collections — use `[]`; include operation + id in every API error (`createErrorResponse`).
