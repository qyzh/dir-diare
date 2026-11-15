# Architecture

The application remains one Next.js application backed by MongoDB. Domain language is defined in [CONTEXT.md](../CONTEXT.md).

## Source layout

`app/` holds routes, `components/` holds UI and `lib/` holds logic. Inside `lib/`, the folder says where code may run:

| Folder             | Contents                                                                                    | Rule                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `lib/server/`      | `content/` (domain modules), `http/` (route adapters), `storage/` (Mongo, GridFS), `auth/` | Imports `server-only`; a client import fails the build      |
| `lib/shared/`      | Pure code: MDX policy, Share source, slugs, placement, constants, validation                | No Node, browser or Next server APIs; runs anywhere         |
| `lib/client/`      | Browser calls: admin API, image list, share delivery                                        | Uses `fetch`, `navigator` or the DOM                        |
| `lib/canvas/`      | Scene math and drawing for the dune, vortex, grid and launch canvases                       | Pure or canvas-only; the React wrappers live in `components/scenes/` |

`components/` groups UI by role: `article/`, `share/`, `mdx/` (components that posts use by tag name), `scenes/`, `shell/`, `motion/` and `ui/`. The admin area keeps its own tree under `app/(admin)/x/_components/`: `content/` (logic), `forms/`, `editor/`, `list/`, `shell/` and `ui/`.

Client files import domain types from `lib/server/` with `import type` only.

## Modules and test surfaces

| Module                                                   | Behavior owned by its interface                                                          | Existing adapters                                     |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `src/lib/server/content/posts.ts` | Published/draft reads, related writing, journal write defaults and validation            | Next cache, Mongo document operations                 |
| `src/lib/server/content/art-posts.ts` | ArtPost reads and permitted write fields                                                 | Next cache, Mongo document operations                 |
| `src/lib/server/content/songs.ts`, `notes.ts`, `tags.ts` | Content-specific required fields, optional values, dates and permitted edits             | Next cache, Mongo document operations                 |
| `src/lib/server/content/kudos.ts` | Reading and toggling kudos for published Posts; the count moves only when a reader's record changes and never below zero | Mongo `post_kudos` records and the Post `kudos` field; the route adds rate limits and the reader cookie |
| `src/lib/canvas/dot-field.ts`, `dunes.ts`, `vortex.ts` | Stippled scenes: where each dot goes per frame (`placeDunes`, `placeVortex`), the brightness ramp and level-bucket painting | `components/scenes/use-dot-canvas.ts` runs them: sizing, 30 fps loop, reduced-motion still frame, resize, pointer |
| `src/lib/shared/share-source.ts` | Share-source identity, copy payload, story path and text clamping | og routes, server pages, share menus |
| `src/lib/client/share-delivery.ts` | Copying, native sharing, download fallback and delivery outcomes | Browser clipboard, native sharing, download |
| `src/components/share/` hooks | Selection following, panel placement, share actions with busy state and toast; the two share menus only render | `lib/shared` placement and focus rules, `lib/client` delivery |
| `src/lib/shared/mdx.ts` | Shared syntax policy, plugin ordering and lowercase mark normalization                   | Published RSC rendering, editor-preview serialization |
| `src/lib/client/image-list.ts` | Status checking, payload validation and image-list normalization                         | Browser fetch                                         |
| `src/lib/server/storage/images.ts` | Upload/download/list behavior; missing-file versus storage-error distinction             | Mongo GridFS                                          |
| `src/lib/server/storage/db-helpers.ts` | Document mapping, immutable id protection and storage timestamps                         | Mongo driver                                          |
| `src/app/(admin)/x/_components/editor/markdown/` | Markdown editing: pure text edits per toolbar/MDX action, undo history, shortcut map, unsaved drafts per editor | Browser localStorage (injected), textarea selection |
| `src/app/(admin)/x/_components/content/`                 | Admin load/save/delete flows per Content kind: form⇄request mapping, date baseline, slug-following, toasts and navigation | `admin-api` over fetch; an in-memory API in tests |

A module earns depth by owning behavior that callers would otherwise repeat. The two MDX rendering adapters share policy while retaining their different execution models. Sharing menus retain selection, focus and placement behavior; image delivery no longer requires duplicated orchestration.

## Content writes

Route adapters authenticate before reading write bodies, delegate to the content module, then invalidate cache tags and paths after success. Malformed JSON and domain validation failures produce 400; unexpected failures retain generic 500 responses and server-side logging.

- Post creation owns slug generation, draft defaults, publication date, tags and author. Post edits retain the existing required title/content contract, allow publication transitions and explicit citation clearing, and keep the original publication date unchanged.
- A Post slug is unique: create and edit answer 409 when another Post has it. An edited slug goes through `toSlug` and must keep a letter or digit. Changing it moves the Post: `/w/<old>` answers 404 with no redirect and no record of the old slug, kudos records (`post_kudos`, keyed by slug) move with it, and `/w/<old>` links in Post and project text and summaries are rewritten. The route purges the `posts` and `artposts` tags, `/w` and both addresses. A slug sent back unchanged is ignored, so an older slug that predates `toSlug` survives a save.
- ArtPost edits retain supported slug, publication-date and image changes. Journal and art authors are server-controlled; Note author/source remain editable attribution.
- Song and Note edits retain partial-field updates. Optional text may be empty to clear it; supplied required text cannot be blank, and dates must be valid ISO calendar dates or timestamps.
- Fields outside each write allowlist are discarded. Client ids, kudos and storage-managed timestamps are never forwarded as editable content.
- Tag name/description/icon validation occurs in the tag module, including normalization of its derived slug.
- `lib/shared/slug.ts` `toSlug` is the one rule for making slugs from text: Tag slugs, the ProjectForm suggestion, new Post addresses and edited Post slugs use it. A Post title with no letters or digits gets a dated `post-YYYYMMDD-HHMMSS` address. Stored slugs are rewritten only when an admin changes one.
- A Tag page exists while a published Post carries the Tag by name. `getTagPage`, `getTagsWithPublishedPosts` and `tagPageExists` in the tags module own that rule for the page, the sitemap and the proxy.

No schema migration or alternate datastore is introduced. Existing stored content is rewritten only when a Post slug changes, as above.

## Admin editing

Each Content kind has an admin description in `content/kinds/` (noun, label, admin paths, its `admin-api` calls, form values, and how they become create and update requests). `contentEditor.ts` holds the pure flows: open an item into an editing session, save against the session's baseline, create. `useContentList`, `useContentEditor` and `useContentCreator` connect those flows to React, the toaster and the router. Pages and forms only render.

- A date field is sent only when it differs from the values last loaded or saved; the saved values become the new baseline.
- A failed save is reported inline in the form; a failed delete is reported by toast, because the editor has no delete banner. Success is a toast.
- After a create or delete the editor returns to the kind's list. A post or project whose slug changes moves to its new edit address.
- The rail, its create menu, the dashboard and the list pages read paths and labels from the kind descriptions; icons and menu order stay in `AdminSidebar.tsx`.

## Source identity and failures

Art sharing preserves `/l/` in both the copied link and story footer. Journal, Note and Song sources preserve their existing destinations. Native-share cancellation is distinct from success; unsupported or failed sharing downloads the image already fetched rather than fetching it again.

The manager and editor picker consume the same image-list interface. A genuine empty list is distinct from malformed data, unauthorized responses and storage failure; both callers offer retry. GridFS's specific missing-file outcome maps to 404, while other storage failures propagate to 500.

Editor preview serialization checks admin access. Preview effects discard responses after their source changes or the preview unmounts.

## Decision log

| Date       | Decision                                                            | Rationale                                                                                                                                |
| ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-08-21 | Keep Next cache in the content modules; defer repository extraction | One datastore at personal scale. A second datastore or concrete test need must justify a new seam.                                       |
| 2026-08-21 | Centralize document operations and mapping in `db-helpers.ts`       | Keep routine storage behavior local. GridFS has its own existing adapter in `images.ts`; related-post projections still use Mongo types. |
| 2026-08-21 | Keep the monolith                                                   | Splitting one personal diary would add coordination without useful leverage.                                                             |
| 2026-10-27 | Deepen existing content, sharing, MDX and uploaded-image modules    | Consolidate demonstrated duplicate behavior and failure handling instead of introducing repository interfaces.                           |
| 2026-10-27 | Store regression checks with their code                             | A fresh checkout must not depend on hidden tests copied from another worktree.                                                           |
| 2026-11-08 | Share one loop for the dune and vortex canvases; leave grid and launch | The two stippled scenes duplicated their loop and painting exactly; the grid and launch scenes redraw only on change and share less, and the 647-line launch scene would carry the risk. |
| 2026-11-07 | Arrange `src` by runtime: `lib/server`, `shared`, `client`, `canvas` | Logic and UI were mixed in flat folders; the folder now states where code runs, and `server-only` enforces the server side.             |
| 2026-11-07 | Deepen the admin side of each Content kind                          | Five near-identical list/create/edit page sets repeated loading, mapping, date and error handling; one module now owns them.            |

See [TESTING.md](TESTING.md) for executable coverage and verification limits.
