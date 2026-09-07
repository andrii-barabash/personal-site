# personal-site

A personal site: static, monochrome, no runtime framework.

- **Framework** — [Astro](https://astro.build) 7, static output
- **Content** — one typed file, [`src/data/profile.ts`](src/data/profile.ts),
  validated at build time
- **JavaScript shipped** — roughly 2 KB, all of it optional enhancement
- **Hosting** — Cloudflare Pages (see [`docs/DEPLOY.md`](docs/DEPLOY.md))

## Getting started

```bash
npm install
npm run dev
```

Then open <http://localhost:4321>.

## Changing what the site says

Everything is in [`src/data/profile.ts`](src/data/profile.ts). Nothing else
contains copy. The file is parsed against a schema when the site builds, so a
missing field or a malformed link fails the build instead of shipping.

Placeholders left over from setup are marked `TODO(content)`:

```bash
npm run content:todo
```

## Commands

| Command                | What it does                                         |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Dev server with hot reload on :4321                  |
| `npm run build`        | Production build into `dist/`                        |
| `npm run preview`      | Serve `dist/` exactly as Cloudflare will             |
| `npm run verify`       | Format, lint, types, unit tests, build — the CI gate |
| `npm run test`         | Unit tests (Vitest)                                  |
| `npm run test:e2e`     | Browser tests incl. accessibility (Playwright + axe) |
| `npm run test:e2e:ui`  | The same suite in Playwright's interactive runner    |
| `npm run shots`        | Full-page screenshots into `.screenshots/`           |
| `npm run og`           | Regenerate the social card at `public/og.png`        |
| `npm run content:todo` | List remaining content placeholders                  |

Run `npm run verify` before pushing. It is the same sequence CI runs.

## How it is put together

```
src/
  data/profile.ts     all copy, plus the schema that validates it
  layouts/Base.astro  <head>, SEO, JSON-LD, theme bootstrap
  components/         Hero, TopBar, Section, Footer, SheetFrame
  pages/              index.astro, 404.astro, robots.txt.ts
  scripts/site.ts     the only client-side JS
  styles/global.css   design tokens, reset, base type
public/_headers       security and cache headers for Cloudflare
```

Section styling lives with the section that uses it, in scoped `<style>`
blocks. `global.css` holds only what is genuinely global, inside cascade
layers, so component styles win without specificity fights.

## Design

Greyscale, with pure white (pure black in light mode) reserved as the only
accent. The page is framed as a technical drawing: hairline column guides,
corner registration marks, monospaced field labels, and a pointer crosshair.

Both themes are real. The theme follows the operating system until the visitor
overrides it, and the choice is applied before first paint so it never flashes.

Everything that moves is optional. Entrance animations, scroll reveals and the
crosshair all check `prefers-reduced-motion`, and the scroll reveals use
[scroll-driven animations](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline)
behind an `@supports` guard, so browsers without support show the content
outright rather than hiding it behind JavaScript that might not run.

## Accessibility

Checked, not assumed. Every colour pair in the palette meets WCAG AA for its
text size, and `npm run test:e2e` runs axe-core against the built page on both
Chromium and WebKit. There is a skip link, focus is always visible, and the
document uses real landmarks and heading order.
