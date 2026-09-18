# CLAUDE.md

Working notes for Claude Code in this repo. Read before changing things.

## What this is

A static personal site built with Astro 7. Output is plain HTML/CSS plus
~2 KB of optional JavaScript. It deploys to Cloudflare Pages from GitHub
Actions. There is no server, no database and no runtime framework — if a
change seems to need one, that is worth questioning first.

## Where things live

- **Copy** lives in `content/`: `site.ts` (identity, links, every homepage
  string), `projects/*.mdx` and `writing/*.mdx`. Frontmatter schemas are in
  `src/content.config.ts`; the site config validates itself with Zod at import.
  Invalid content fails the build. Change the schema when the shape changes.
- **Routing**: `/` (homepage), `/work` and `/work/[slug]`, `/writing` and
  `/writing/[slug]`, `/404`. The slug is the MDX filename unless frontmatter
  overrides it. Drafts (`draft: true`) are excluded everywhere.
- **Section styles** live in scoped `<style>` blocks in the component that
  uses them. `src/styles/global.css` holds only tokens, reset and base type,
  all inside `@layer`, so unlayered component styles win without `!important`.
- **The only client JS** is `src/scripts/site.ts`: theme toggle and the
  scroll reveal. The brief allows nothing else. Both are enhancements — the
  page must remain correct with JavaScript disabled. Keep it that way.
- **The mobile menu is a `<details>`** so it needs no JS. On desktop the panel
  is forced open with `::details-content`; browsers without that pseudo keep
  the Menu toggle instead of losing the nav. Do not replace this with JS.

## Commands

`npm run verify` is the gate: format, lint, types, unit tests, build. Run it
before claiming a change works. `npm run test:e2e` additionally runs the
browser and accessibility suite and is slower; run it when you touch markup,
styles or the CSP.

## Looking at the site in a browser

`.claude/launch.json` defines the dev server, so `preview_start` with the name
`site` opens the Browser pane at <http://localhost:4321>. From there
`read_page`, `find`, `read_console_messages` and `read_network_requests` work
against the live page, and `javascript_tool` is useful for reading computed
styles when a layout looks wrong.

Two things about the pane that will waste time if you do not know them:

1. **Astro 7 daemonises the dev server** in agent environments. `preview_start`
   returns before the server is listening, so an immediate screenshot can be
   blank or catch a page mid-animation. Poll the port before looking:
   `curl -s -o /dev/null -w "%{http_code}" http://localhost:4321/`.
   Use `npx astro dev stop` to shut it down — killing the shell does not.
2. **A hidden pane does not render.** Screenshots go stale and
   `requestAnimationFrame` never fires, so `javascript_tool` calls that await a
   frame will hang until they time out. `tabs_select` fronts the tab first.

For anything visual, prefer the project's own capture script over pane
screenshots — it is deterministic, captures the full page, and does both
themes:

```bash
npm run shots     # .screenshots/{desktop-dark,desktop-light,mobile-dark}.png
```

## Gotchas already paid for

Do not undo these without a reason; each one cost a debugging cycle.

- **The CSP is real and it will block you.** `security.csp` in
  `astro.config.mjs` emits a `<meta>` policy with per-build hashes. Playwright's
  `addStyleTag` and any inline `style="..."` attribute are refused. That is why
  the hero's stagger indices are `:nth-child` rules rather than inline custom
  properties, and why `scripts/capture.mjs` removes nodes instead of hiding
  them with injected CSS.
- **`upgrade-insecure-requests` is deliberately absent** from the CSP. WebKit
  applies it to `http://localhost` subresources, which then fail the TLS
  handshake and break `astro preview` in Safari and in the mobile test project.
  Every asset is same-origin and relative, and HSTS covers production.
- **`astro preview` auto-backgrounds itself** when it detects an agent shell,
  which makes Playwright report "webServer exited early". Both
  `playwright.config.ts` and `scripts/capture.mjs` set
  `ASTRO_PREVIEW_BACKGROUND=0` to keep it in the foreground. Any value works;
  the check is for presence, not truthiness.
- **`eslint-plugin-jsx-a11y` is not installed.** Its current release caps ESLint
  at 9, and `eslint-plugin-astro` 3.x requires 10. Accessibility is covered by
  axe-core in `tests/e2e/site.spec.ts` instead, which tests the rendered page
  rather than the template. Revisit if the plugin ships ESLint 10 support.
- **TypeScript is pinned to 6.x.** `typescript-eslint` and `@astrojs/check` both
  refuse TypeScript 7.
- **Prettier does not touch `content/**/*.mdx`.** Its MDX support predates the
  current syntax and rewrites `{/* */}` comments into `{/_ _/}`, which breaks
  the build. `.prettierignore` excludes them; format MDX by hand.
- **Playwright runs on port 4329, not 4321.** With `reuseExistingServer` on, a
  dev server left on 4321 gets tested instead of the production build — and
  the dev toolbar adds its own `h1`s, so "one h1 per page" fails mysteriously.
- **The first Lighthouse run lies.** A cold Chrome launch reported FCP 8.7 s;
  the next three runs reported 1.3 s and a perfect score. Run it three times
  before believing a bad number.
- **Unset GitHub Actions variables arrive as `''`, not `undefined`.** The
  first CI run failed because `astro.config.mjs` used `??` for the `SITE_URL`
  fallback. It is `||` now. Apply the same rule to any future `vars.*` input.
- **`gh` credentials live in the macOS keyring**, which the sandboxed shell
  cannot read — `gh` and `git push` report "not logged in" there. Run them with
  the sandbox disabled.

## Design constraints

Editorial, near-monochrome. Newsreader (serif) for headings, Familjen Grotesk
for body, IBM Plex Mono for metadata. One accent — sienna, `--accent` — used
only on links, hover states and the primary button. The focus ring is a
separate functional colour. Tone of copy: senior operator, not portfolio
designer; no superlatives, no "passionate about", no emoji.

Before adding a colour, a font, a gradient or a rounded corner, check it
against that.

Contrast is verified, not eyeballed: every text token meets WCAG AA against its
background, and axe enforces it in CI. If you change a palette token, re-check
the ratio rather than trusting that it looks fine on your display.
