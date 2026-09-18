# personal-site

Personal site for a product manager working across institutional finance and
digital assets. Static, editorial, near-monochrome, ~2 KB of client JavaScript.

- **Framework** — [Astro](https://astro.build) 7, static output
- **Content** — MDX under [`content/`](content/), a single config object in
  [`content/site.ts`](content/site.ts); all validated at build time
- **Hosting** — Cloudflare Pages via GitHub Actions ([`docs/DEPLOY.md`](docs/DEPLOY.md))
- **Lighthouse (mobile)** — 100 performance · 100 accessibility · 100 best practices · 100 SEO

## Getting started

```bash
npm install
npm run dev
```

Then open <http://localhost:4321>.

## Adding a project

Create a file in `content/projects/`. The filename is the URL:
`content/projects/my-project.mdx` → `/work/my-project`.

```mdx
---
title: My project
summary: One line, shown in lists and as the page description.
role: Product lead
year: 2024
tags: [Digital assets, Data infrastructure]
featured: true # true = appears on the home page
status: shipped # shipped | ongoing | archived  (ongoing renders "2024–")
cover: /covers/my-project.jpg # optional; put the file in public/covers/
---

## The problem

Body is MDX: Markdown plus the occasional component. Keep it at the level of
problem, approach and what you owned.
```

Projects are sorted by `year`, newest first. The home page shows only
`featured: true`; `/work` shows everything. A missing or malformed field fails
the build with a message naming the file.

## Adding a post

Copy `content/writing/_template.mdx`, rename it, fill in the frontmatter and
set `draft: false`. Drafts never render anywhere. The home page shows the
three newest posts and hides the section entirely when there are none.

## Editing everything else

[`content/site.ts`](content/site.ts) holds the name, employer, hero copy,
stats, focus areas, about text, contact links, résumé path and SEO strings.
Nothing else on the home page contains copy. Placeholders left from setup are
marked `TODO(content)`:

```bash
npm run content:todo
```

Replace `public/portrait.jpg` and `public/resume.pdf` with the real files; the
committed ones are placeholders, and `npm run assets` will not overwrite them
once they exist.

## Analytics

Set `PUBLIC_PLAUSIBLE_DOMAIN` (see `.env.example`) to load Plausible. When it
is unset no analytics script ships and the Content Security Policy stays
closed to third-party hosts.

## Commands

| Command                | What it does                                         |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Dev server with hot reload on :4321                  |
| `npm run build`        | Production build into `dist/`                        |
| `npm run preview`      | Serve `dist/` exactly as Cloudflare will             |
| `npm run verify`       | Format, lint, types, unit tests, build — the CI gate |
| `npm run test:e2e`     | Browser tests incl. accessibility (Playwright + axe) |
| `npm run shots`        | Full-page screenshots into `.screenshots/`           |
| `npm run og`           | Regenerate the social card at `public/og.png`        |
| `npm run assets`       | Regenerate favicons; create placeholders if missing  |
| `npm run content:todo` | List remaining content placeholders                  |

Run `npm run verify` before pushing. It is the same sequence CI runs.

## Deploying

Push to `main`. GitHub Actions runs the full verification, then deploys the
tested build to Cloudflare Pages. First-time setup — the Cloudflare project,
the repository secrets, and pointing the domain — is in
[`docs/DEPLOY.md`](docs/DEPLOY.md).

## How it is put together

```
content/
  site.ts             identity, links and homepage copy (schema-validated)
  projects/*.mdx      one file per project
  writing/*.mdx       one file per post; _template.mdx is a draft to copy
src/
  content.config.ts   frontmatter schemas for the two collections
  lib/content.ts      sorting, slugs, date formatting
  layouts/Base.astro  <head>, SEO, JSON-LD, theme bootstrap, analytics
  components/         Header, Hero, Stats, Focus, WorkList, Writing, About, Footer
  pages/              index, work/, writing/, 404, robots.txt
  scripts/site.ts     the only client JS: theme toggle, scroll reveal
  styles/global.css   tokens, reset, base type, prose
public/_headers       security and cache headers for Cloudflare
```

## Design

Editorial and typographic: Newsreader for headings, Familjen Grotesk for body,
IBM Plex Mono for metadata. Near-monochrome with one accent (sienna) used only
for links, hover states and the primary button. Light and dark follow the OS
until the visitor overrides them; the choice is applied before first paint.

Motion is limited to a 180 ms fade-and-rise as sections enter, off under
`prefers-reduced-motion`, and never load-bearing — without JavaScript the
content is simply there.

## Accessibility

Every colour pair meets WCAG AA in both themes, and `npm run test:e2e` runs
axe-core against the built pages on Chromium and WebKit. One `h1` per page,
real landmarks, a skip link, visible focus, 44 px tap targets, dimensions on
every image.
