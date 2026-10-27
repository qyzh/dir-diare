# Architecture

The application remains one Next.js application backed by MongoDB. Domain language is defined in [CONTEXT.md](../CONTEXT.md).

## Modules and test surfaces

| Module                                                   | Behavior owned by its interface                                                          | Existing adapters                                     |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `src/lib/posts.ts`                                       | Published/draft reads, related writing, journal write defaults and validation            | Next cache, Mongo document operations                 |
| `src/lib/artpost.ts`                                     | ArtPost reads and permitted write fields                                                 | Next cache, Mongo document operations                 |
| `src/lib/song.ts`, `src/lib/noteq.ts`, `src/lib/tags.ts` | Content-specific required fields, optional values, dates and permitted edits             | Next cache, Mongo document operations                 |
| `src/lib/share-utils.ts`                                 | Share-source identity, copy payload, story path, image preparation and delivery outcomes | Browser clipboard, native sharing, download           |
| `src/lib/mdx.ts`                                         | Shared syntax policy, plugin ordering and lowercase mark normalization                   | Published RSC rendering, editor-preview serialization |
| `src/lib/image-list.ts`                                  | Status checking, payload validation and image-list normalization                         | Browser fetch                                         |
| `src/lib/images.ts`                                      | Upload/download/list behavior; missing-file versus storage-error distinction             | Mongo GridFS                                          |
| `src/lib/db-helpers.ts`                                  | Document mapping, immutable id protection and storage timestamps                         | Mongo driver                                          |

A module earns depth by owning behavior that callers would otherwise repeat. The two MDX rendering adapters share policy while retaining their different execution models. Sharing menus retain selection, focus and placement behavior; image delivery no longer requires duplicated orchestration.

## Content writes

Route adapters authenticate before reading write bodies, delegate to the content module, then invalidate cache tags and paths after success. Malformed JSON and domain validation failures produce 400; unexpected failures retain generic 500 responses and server-side logging.

- Post creation owns slug generation, draft defaults, publication date, tags and author. Post edits retain the existing required title/content contract, allow publication transitions and explicit citation clearing, and keep the slug and original publication date unchanged.
- ArtPost edits retain supported slug, publication-date and image changes. Journal and art authors are server-controlled; Note author/source remain editable attribution.
- Song and Note edits retain partial-field updates. Optional text may be empty to clear it; supplied required text cannot be blank, and dates must be valid ISO calendar dates or timestamps.
- Fields outside each write allowlist are discarded. Client ids, kudos and storage-managed timestamps are never forwarded as editable content.
- Tag name/description/icon validation occurs in the tag module, including normalization of its derived slug.

No schema migration or alternate datastore is introduced. Existing stored content is not rewritten.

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

See [TESTING.md](TESTING.md) for executable coverage and verification limits.
