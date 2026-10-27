# Testing

Run `npm run test` for Vitest, `npm run typecheck` for TypeScript, and `npm run format:check` when targeting dev/main. Run `npm run build` for substantial runtime changes and before a commit or PR.

Regression test sources and fixtures belong in Git. Only generated output is ignored. Fresh worktrees receive tests from Git; the worktree helper copies only the ignored local environment file. Include new test sources with the code change before publishing.

## Safety-net map

| Test file                                | Exercised behavior                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/posts.test.ts`                  | Published filter/order, missing slugs, related-post projection/exclusion/limit, document ids and immutable-id updates                                                    |
| `src/lib/content-writes.test.ts`         | Domain write defaults, allowlists, required fields, publication transitions, citation clearing, attribution, dates, partial edits and rejection before the Mongo adapter |
| `src/lib/content-routes.test.ts`         | Existing create-form payloads, invalid input, malformed JSON, unauthorized create/edit requests, successful cache invalidation and generic storage errors                |
| `src/lib/share-utils.test.ts`            | Journal/art/note/song source identity, attribution, native-share success/cancellation, one-fetch fallback, download and HTTP failure                                     |
| `src/components/article-footer.test.tsx` | Art source path retained without a journal kudos slug                                                                                                                    |
| `src/components/share-story.test.tsx`    | SSR trigger and closed-menu behavior                                                                                                                                     |
| `src/lib/image-list.test.ts`             | Valid/empty/malformed image lists, unauthorized/500 responses and network failure                                                                                        |
| `src/lib/images.test.ts`                 | GridFS missing-file distinction and 401/400/404/500 deletion responses                                                                                                   |
| `src/lib/mdx.test.tsx`                   | Matching fixture output through publication and authenticated preview adapters; headings, tables, frontmatter, smart quotes, marks and annotations                       |
| `src/lib/popover-placement.test.ts`      | Desktop/mobile viewport clamping, flipping and custom spacing                                                                                                            |
| `src/components/ui/ukcite.test.tsx`      | Citation anchors, bibliography and author formatting                                                                                                                     |

The Mongo adapter and Next cache are replaced at their existing import seams. No production writes are required. The interface is the test surface: content tests exercise the actual domain writes and document operations, and route tests retain HTTP translation and authorization checks.

## Validation limits

A passing mocked suite does not prove hosted database permissions, live writes, GitHub OAuth, operating-system sharing support or touch/keyboard behavior. Build success and browser checks should be reported separately. Native sharing still needs a real device/browser check; cancellation and fallback are covered with controlled browser adapters.

The old `posts.characterization.test.ts` mentioned in earlier notes is superseded by the actual files above. The suite uses the versions installed from package-lock.json; consult package.json for current commands instead of older pnpm instructions.

## Architecture cleanup verification — 2026-10-27

Final test, typecheck and production-build verification uses Node 24.21.0 and npm 11.19.0.

- `npm run test`: 90 checks pass across 11 files. The same suite passes from a source snapshot containing Git-visible source files (including pending additions), existing installed dependencies, and no environment file or ignored local tests.
- `npm run build`: production compilation, TypeScript and generation of 34 pages pass. The existing Edge Runtime deprecation warning remains.
- Controlled browser fixtures exercise the actual manager and editor picker on 500/retry, selected-image insertion, preview responses arriving out of order or after clearing, the actual ArtPost copy-link menu, and read-only author fields in art create/edit and journal edit. No browser errors are reported.
- OAuth, native operating-system sharing and live database writes are not exercised. The production build performs its normal database reads.
