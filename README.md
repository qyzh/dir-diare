# dir-diare: A Digital Diary

<img width="1684" height="1153" alt="postcard-2026-10-28_01-50-05" src="https://github.com/user-attachments/assets/1f99afd9-faa1-4cb7-86a1-3709975c8f30" />

> "Notes on building things, reading things, and the slow accumulation of days."

Welcome to **dir-diare**, a personal corner of the internet that blends a directory structure with the intimacy of a diary. It's a mental dump folder for code, projects, music, and thoughts—raw, weird, and built with a retro pixel-CLI aesthetic.

## Name Origin

The name is a play on **"directory"** and **"diary"**. In programming, a directory (or `dir`) is where we store files; here, it's where I store thoughts, rants, and experiments.

## Aesthetic & Design

A "pixel terminal" on graph paper:

- **Typography**: Pixelify Sans (headings), Courier Prime (body and code) and Reenie Beanie (handwritten notes in the margins).
- **Themes**: four palettes, chosen from a ring of live preview cards behind the swatch button in the header. A theme changes colours only; the layout stays the same.
    - **dirOridiare** (default): warm charcoal with an old-gold accent
    - **dirAsh**: pure greys with a white accent
    - **dirBurgundir**: violet-black with a wine-red glow
    - **dirPaper**: cream paper with sepia ink, the one light theme
- **Dot scenes**: stippled canvas scenes drawn in the theme's colours: a graph-paper grid on the home page, a point-cloud survey map under every page's footer, a black hole on the 404 page and dunes around a glowing gate on the unauthorized page. With reduced motion they draw a single still frame.
- **Components**: terminal-style UI and MDX pieces (callouts, annotation marks, tag users, citations) live in `src/components/ui` and `src/components/mdx`.

## Key Features

- **Journal (`/w`)**: MDX posts with tags (`/w/tags/<tag>`), syntax-highlighted code, a table-of-contents rail, reading progress, related posts and kudos.
- **Projects (`/l`)**: rows beside one cover plate that shows the cover of the row you point at, the year handwritten in the margin, and links to the live site and source. Each project has its own page.
- **Songs (`/m`)**: favourite tracks grouped by day. Each song starts with a pixel waveform drawn from its title and singer, and a playhead steps across it on hover.
- **Quotes (`/n`)**: quotes with the speaker handwritten underneath. Source links read as words ("watch from 1:33:08", "read on Threads").
- **Gallery (`/g`)**: a visual archive of photographs, served from the author's Unsplash account.
- **About (`/about`)**: who's behind the site, and what writing, projects, notes, and music live here.
- **Sharing**: select a passage in a post to copy it as a quote or share it as an image. Every post, project, quote and song can be shared as a link or as a story image (1080 × 1920), each kind with its own design: a pin on the survey map for posts and projects, a handwritten note for quotes, a waveform stopped at "this part" for songs.
- **Admin Dashboard (`/x`)**: a GitHub OAuth panel limited to one admin account, for posts, projects, songs, quotes, tags and images. The markdown editor has a live preview, a focus mode, and offers back unsaved drafts.

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Server Components, ISR) on React 19 and TypeScript
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com) with theme tokens; [next-themes](https://github.com/pacocoursey/next-themes) for the theme switch
- **Database**: [MongoDB](https://www.mongodb.com/), with GridFS for uploaded images
- **Authentication**: [NextAuth.js](https://next-auth.js.org/) (GitHub OAuth, allowlisted by GitHub user id)
- **MDX**: [next-mdx-remote](https://github.com/hashicorp/next-mdx-remote) with [sugar-high](https://github.com/huozhi/sugar-high) syntax highlighting
- **Images**: share and story images rendered on the Edge runtime (`src/app/og`)
- **Icons**: [Hugeicons Free](https://hugeicons.com/) (`@hugeicons/core-free-icons` Stroke Rounded + `@hugeicons/react`)
- **Typography**: Google Fonts (Pixelify Sans, Courier Prime, Reenie Beanie)
- **Testing**: [Vitest](https://vitest.dev/)
- **Deployment**: [Vercel](https://vercel.com) (with Analytics and Speed Insights)

## Development

Requires Node 24 and npm 11. Create `.env.local` with `MONGODB_URI`, `GITHUB_ID`, `GITHUB_SECRET`, `ADMIN_GITHUB_ID`, `NEXT_PUBLIC_ADMIN_GITHUB_ID`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `KUDOS_SECRET`, `UNSPLASH_ACCESS_KEY` and `UNSPLASH_USERNAME`.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run test       # Vitest
npm run typecheck
npm run build
```

Branches, pull requests and releases follow [AGENTS.md](AGENTS.md) and [.github/RELEASING.md](.github/RELEASING.md).

## License

1.  You are free to use this code as inspiration.
2.  Please do not copy it directly.
3.  Crediting the author is appreciated.
