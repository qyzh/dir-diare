# dir-diare: A Digital Diary

<img width="1887" height="928" alt="image" src="https://github.com/user-attachments/assets/3b65ea2e-be39-4aaf-b3a4-12ad4b43ba0a" />

> "Notes on building things, reading things, and the slow accumulation of days."

Welcome to **dir-diare**, a personal corner of the internet that blends a directory structure with the intimacy of a diary. It's a mental dump folder for code, art, music, and thoughts—raw, weird, and built with a retro pixel-CLI aesthetic.

## Name Origin

The name is a play on **"directory"** and **"diary"**. In programming, a directory (or `dir`) is where we store files; here, it's where I store thoughts, rants, and experiments.

## Aesthetic & Design

The project features a "pixel terminal" theme redesign:

- **Typography**: Pixelify Sans (headings) paired with Courier Prime (body/code) and Reenie Beanie (handwriting) for a retro terminal feel.
- **Color Palette**: Dark tones (`#1e1e1e` background) with a warm gold accent (`#c4aa7e`) and muted text scales.
- **UI Components**: Custom `uk*`-prefixed components (buttons, callouts, tag users, badges) that mimic CLI elements and terminal windows.

## Key Features

- **Journal (`/w`)**: MDX articles and long-form thoughts on technology and life, with tags, syntax-highlighted code, and TOC.
- **Art Showcase (`/l`)**: A collection of things crafted or worked on, with per-post detail pages.
- **Songs (`/m`)**: Favourite tracks, grouped by date, with covers and shareable story cards.
- **NoteQ (`/n`)**: Quick quotes and snippets, with clickable source links.
- **Gallery (`/g`)**: A visual archive of photographs, served from the user's Unsplash account.
- **About (`/about`)**: Who's behind the site, and what writing, art, notes, and music live here.
- **Admin Dashboard (`/x`)**: A secure, GitHub OAuth-protected panel for CRUD of posts, art posts, notes, tags, songs, and images.
- **Kudos**: Readers can give kudos to journal posts.

## Tech Stack

Built for performance and a modern developer experience:

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, ISR, Server Components)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com) (Modern, ultra-fast CSS framework)
- **Database**: [MongoDB](https://www.mongodb.com/) (GridFS for large assets, server-side data fetching)
- **Authentication**: [NextAuth.js](https://next-auth.js.org/) (GitHub OAuth with restricted access)
- **MDX**: [next-mdx-remote](https://github.com/hashicorp/next-mdx-remote) with [sugar-high](https://github.com/huozhi/sugar-high) syntax highlighting
- **Icons**: [Hugeicons Free](https://hugeicons.com/) (`@hugeicons/core-free-icons` Stroke Rounded + `@hugeicons/react`)
- **Typography**: Google Fonts (Pixelify Sans, Courier Prime, Reenie Beanie)
- **Deployment**: [Vercel](https://vercel.com) (with Analytics and Speed Insights)

## Environment Setup

Create a `.env.local` file in the root directory and add the following:

```env
MONGODB_URI=your_mongodb_uri
GITHUB_ID=your_github_client_id
GITHUB_SECRET=your_github_client_secret
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000

# Admin allowlist — immutable GitHub numeric id (fail-closed if unset).
# Look up via https://api.github.com/users/<username> ("id" field).
ADMIN_GITHUB_ID=4543282
# Same value, exposed to the browser for the /x client gate.
# The numeric id is public (visible on api.github.com), not a secret.
NEXT_PUBLIC_ADMIN_GITHUB_ID=4543282

# Optional: HMAC secret for kudos cookies. Unset, kudos identity is a no-op.
KUDOS_SECRET=your_kudos_secret

# Optional integrations
UNSPLASH_ACCESS_KEY=your_unsplash_access_key
UNSPLASH_USERNAME=your_unsplash_username
```

## License

1.  You are free to use this code as inspiration.
2.  Please do not copy it directly.
3.  Crediting the author is appreciated.
