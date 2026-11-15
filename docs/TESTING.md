# Testing

Run `npm run test` for Vitest, `npm run typecheck` for TypeScript, and `npm run format:check` when targeting dev/main. Run `npm run build` for substantial runtime changes and before a commit or PR.

Regression test sources and fixtures belong in Git. Only generated output is ignored. Fresh worktrees receive tests from Git; the worktree helper copies only the ignored local environment file. Include new test sources with the code change before publishing.

## Safety-net map

| Test file                                | Exercised behavior                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/server/content/posts.test.ts`                  | Published filter/order, missing slugs, related-post projection/exclusion/limit, document ids and immutable-id updates                                                    |
| `src/lib/server/content/content-writes.test.ts`         | Domain write defaults, allowlists, required fields, publication transitions, citation clearing, attribution, dates, partial edits and rejection before the Mongo adapter |
| `src/lib/server/http/content-routes.test.ts`         | Existing create-form payloads, invalid input, malformed JSON, unauthorized create/edit requests, successful cache invalidation and generic storage errors                |
| `src/lib/shared/share-source.test.ts` | Journal/art/note/song source identity, attribution, excerpt sources, story query strings and text clamping |
| `src/lib/client/share-delivery.test.ts` | Native-share success/cancellation, one-fetch fallback, download, HTTP failure and outcome wording |
| `src/components/article/article-footer.test.tsx` | Art source path retained without a journal kudos slug                                                                                                                    |
| `src/components/share/share-story.test.tsx`    | SSR trigger and closed-menu behavior                                                                                                                                     |
| `src/lib/client/image-list.test.ts`             | Valid/empty/malformed image lists, unauthorized/500 responses and network failure                                                                                        |
| `src/lib/server/storage/images.test.ts`                 | GridFS missing-file distinction and 401/400/404/500 deletion responses                                                                                                   |
| `src/lib/shared/mdx.test.tsx`                   | Matching fixture output through publication and authenticated preview adapters; headings, tables, frontmatter, smart quotes, marks and annotations                       |
| `src/lib/shared/popover-placement.test.ts`      | Desktop/mobile viewport clamping, flipping and custom spacing                                                                                                            |
| `src/app/(admin)/x/_components/content/contentEditor.test.ts` | Admin editing sessions: loading, unchanged dates left out, saved values as the next baseline, project slug renames, validation before requests, create defaults |
| `src/app/(admin)/x/_components/content/kinds/kinds.test.ts` | Per-kind form mapping, citation clearing, post slug sent only when edited and followed after save, publish/unpublish requests and save wording |
| `src/app/(admin)/x/_components/editor/markdown/textEdits.test.ts` | Toolbar wraps, line prefixes at the line start, code blocks on their own line, MDX snippets around the trimmed selection, keyboard shortcuts |
| `src/app/(admin)/x/_components/editor/markdown/editHistory.test.ts` | Undo/redo steps, ignored duplicates, dropped redo future and both ends of the stack |
| `src/app/(admin)/x/_components/editor/markdown/draftStore.test.ts` | Per-editor drafts, malformed values, saved text not revived, failing storage, the offer rule and draft age wording |
| `src/lib/shared/slug.test.ts` | The shared slug rule: punctuation, accents, length cap, empty results and unchanged slugs for existing tags |
| `src/lib/shared/roving-focus.test.ts` | Arrow, Home and End focus movement for the selection bar and the story menu |
| `src/lib/server/content/kudos.test.ts` | Giving and taking back kudos, the zero floor, a lost race on the unique index, drafts |
| `src/lib/server/content/post-slug.test.ts` | Post slug changes: normalizing, 409 for a taken slug, refusing unusable slugs, unchanged and older slugs kept, kudos records and links moved, both addresses purged, unique slugs on create |
| `src/app/api/posts/[slug]/route.test.ts` | Post edit route: non-admins refused before any write, cache purge of old and new address, 409 with its reason |
| `src/lib/shared/post-links.test.ts` | Edited-slug normalization and rejection; rewriting `/w/<slug>` links without touching longer or foreign paths |
| `src/app/api/posts/[slug]/kudos/route.test.ts` | Kudos HTTP answers: 400 slug, 404 draft, 429 per-address limit with Retry-After, signed reader cookie |
| `src/lib/client/kudos-api.test.ts` | Kudos calls: encoded slug, ok, rate-limited, failed and offline results |
| `src/lib/canvas/dot-field.test.ts` | Seeded generator, wide-screen grid, brightness ramp, painting order and frame clearing |
| `src/lib/canvas/dunes.test.ts`, `vortex.test.ts` | Field building, plus one frame of placement: gate centring, shadow thinning, still frames, pointer push and drift, text clearing |
| `src/components/mdx/cite.test.tsx` | Citation anchors, bibliography and author formatting                                                                                                                     |

The Mongo adapter and Next cache are replaced at their existing import seams. Vitest aliases `server-only` to its empty module so tests can import `src/lib/server/` directly. No production writes are required. The interface is the test surface: content tests exercise the actual domain writes and document operations, and route tests retain HTTP translation and authorization checks.

## Validation limits

A passing mocked suite does not prove hosted database permissions, live writes, GitHub OAuth, operating-system sharing support or touch/keyboard behavior. Build success and browser checks should be reported separately. Native sharing still needs a real device/browser check; cancellation and fallback are covered with controlled browser adapters.

The old `posts.characterization.test.ts` mentioned in earlier notes is superseded by the actual files above. The suite uses the versions installed from package-lock.json; consult package.json for current commands instead of older pnpm instructions.

## Architecture cleanup verification — 2026-10-27

Final test, typecheck and production-build verification uses Node 24.21.0 and npm 11.19.0.

- `npm run test`: 90 checks pass across 11 files. The same suite passes from a source snapshot containing Git-visible source files (including pending additions), existing installed dependencies, and no environment file or ignored local tests.
- `npm run build`: production compilation, TypeScript and generation of 34 pages pass. The existing Edge Runtime deprecation warning remains.
- Controlled browser fixtures exercise the actual manager and editor picker on 500/retry, selected-image insertion, preview responses arriving out of order or after clearing, the actual ArtPost copy-link menu, and read-only author fields in art create/edit and journal edit. No browser errors are reported.
- OAuth, native operating-system sharing and live database writes are not exercised. The production build performs its normal database reads.

## Canvas refactor verification — 2026-11-08

The dune and vortex refactor was checked against the previous build with headless Chromium and forced reduced motion, which draws a fixed still frame. `/unauthorized` and a missing page were captured at 1280×800 and 900×700 before and after, and the images were identical (0 differing pixels) once the randomly chosen header logo was masked. Animation and pointer response were checked by eye in the browser.
