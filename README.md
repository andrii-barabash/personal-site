# andriibarabash.com

Personal site of Andrii Barabash, rebuilt from scratch from
[`docs/personal-site-spec.md`](docs/personal-site-spec.md). The previous version
of this repo (an Astro site, last commit `10c4eeb`) lives in Git history only.

The built site is plain HTML, CSS and fonts. It makes no requests to other
hosts, ships no JavaScript, sets no cookies and has no analytics.

## Build and preview

Needs Node 24 (see `.nvmrc`).

```bash
npm install
npm run build   # writes the site to dist/
npm run dev     # serves dist/ at http://localhost:4000 and rebuilds on change
```

`npm run build` fails if any `TODO(Andrii)` is left in the output or an image
has no alt text. `npm run dev` lists leftover TODOs but still serves the site.

## Dependencies and costs

| What | Why | Cost |
|---|---|---|
| [`marked`](https://github.com/markedjs/marked) 18.4.0 | Markdown to HTML | $0, MIT, no dependencies of its own |
| [`yaml`](https://github.com/eemeli/yaml) 2.9.1 | Front matter (the YAML between `---` lines) | $0, ISC, no dependencies of its own |
| IBM Plex Sans, Sans Condensed and Mono | Brand fonts, self-hosted in `static/fonts/` | $0, SIL Open Font License 1.1 (`static/fonts/LICENSE.txt`) |

The font files are IBM's own Latin1 WOFF2 files, unmodified, copied from the
npm packages `@ibm/plex-sans` 2.0.0, `@ibm/plex-sans-condensed` 3.0.0 and
`@ibm/plex-mono` 2.5.0. Those packages are not dependencies of this repo.

Everything else (the build, the templates, the dev server) is in-house code.

## Where things are

```
content/site.md      name, positioning, bio texts, email, social links, page titles
content/career.md    career timeline and education
templates/           HTML templates (JavaScript template literals)
static/              copied as-is into dist/: fonts, CSS, favicon, headshot
build.mjs            reads content/, applies templates/, writes dist/
scripts/dev.mjs      local preview server
docs/                the spec
```

The contact email lives in one place, `content/site.md`.

## Still to add

- **Headshot:** save the LinkedIn profile photo as `static/andrii-barabash.jpg`.
  The About page shows it, with a download link, once the file exists. Until
  then the site has no photo.

## What served andriibarabash.com before the rebuild

Checked on 2026-12-05 with `dig`, `whois` and `curl`, before any file was
deleted, so the switch to the new hosting is deliberate.

**Registrar:** Squarespace Domains LLC. Registered 2024-06-24, expires
2027-06-24. Transfer lock is on (`clientTransferProhibited`). Auto-renew could
not be checked from outside; Andrii confirms it at the registrar.

**DNS:** hosted by Wix, nameservers `ns8.wixdns.net` and `ns9.wixdns.net`.
No DNSSEC (no DS record).

| Name | Type | Value |
|---|---|---|
| `andriibarabash.com` | A | `185.230.63.107` |
| `andriibarabash.com` | A | `185.230.63.171` |
| `andriibarabash.com` | A | `185.230.63.186` |
| `www.andriibarabash.com` | CNAME | `cdn3.wixdns.net` |

There are no AAAA, MX, TXT or CAA records and no `_dmarc` record, so the
domain receives no email.

**What it served:** Wix's "ConnectYourDomain" error page, HTTP 404, on both
`andriibarabash.com` and `www.andriibarabash.com` (plain `http://` redirects to
`https://`). The domain points at Wix, but no Wix site is connected to it.

**The old version of this repo** had a GitHub Actions job that deployed to
Cloudflare Pages. The domain's DNS doesn't point at Cloudflare Pages, so that
version was not what andriibarabash.com served.
