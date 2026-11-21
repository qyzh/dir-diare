# dir-diare

A personal diary collecting journal writing, creative work, quotations, music, and photographs.

## Language

**Post**: A long-form journal entry, either a private draft or published writing. Published Posts are at `/w/<slug>`, which shows published Posts only; the admin previews a draft at `/x/posts/preview/<slug>`. Its slug is unique; changing it moves the Post, and the old address stops working. ArtPost is a separate kind of content.

**ArtPost**: A published entry about creative work or a project, with its own title, body, and optional image.

**Note**: A short quotation or snippet with optional author and source attribution. The collection is `dirnote`; "noteqs" survives only in the `/api/noteqs` and `/x/noteqs` addresses and the cache tag. Its author describes attribution rather than the diary's author.

**Song**: A saved music entry naming a title and singer, with an optional lyric and cover image, grouped by date.

**Tag**: A named topic used to group journal writing, with an optional description and icon. Posts carry a Tag by its name, and its slug is unique. Renaming a Tag renames it on every Post; a Tag still carried by a Post cannot be deleted.

**Uploaded image**: An image added by the diary's author for use in content. It can remain referenced by older writing after leaving the current editor.

**Share source**: The original Post, ArtPost, Note, or Song behind a shared link or story image. A selected excerpt retains the source of the writing it came from.

**Content kind**: One of Post, ArtPost, Note, Song, or Tag as the HTTP layer sees it: its routes, cache tag, and the pages that must be purged when it changes.

**Viewer**: Whoever is reading a request to the HTTP API. Only an admin Viewer may see a draft Post; every other Viewer sees published writing only.
