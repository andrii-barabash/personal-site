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
npm run check   # the acceptance checks (spec section 10); run before every deploy
```

`npm run build` fails if any `TODO(Andrii)` is left in the output or an image
has no alt text. `npm run dev` lists leftover TODOs but still serves the site.

## Checks

`npm run check` builds the site and runs the checks from spec section 10, plus
one more:

1. A clean clone of the last commit builds with `npm install` and
   `npm run build`, and two builds are byte-identical.
2. Nothing loads from another host (`src`, stylesheets, fonts, `url()`,
   `@import`), and every page has a Content-Security-Policy.
3. No JavaScript: the only `<script>` elements are JSON-LD data blocks.
4. Every page has a unique title and description, a canonical URL, Open Graph
   tags and one `h1`.
5. JSON-LD parses and has the required fields on Home, About and every piece.
6. The sitemap lists every page; both feeds are valid Atom with full text;
   `robots.txt`, `llms.txt` and the vCard exist (the vCard has no phone or address).
7. Alt text on every image, AA contrast for every text color, skip link and
   keyboard access.
8. No broken links to this site, including `#fragments`, from pages, feeds,
   the sitemap and `llms.txt`.
9. The footer disclosure is on every page.
10. No `TODO(Andrii)` in `dist/`.
11. No "open to work", "applying" or phone numbers in `dist/`.
12. Page weight under 100 KB (HTML and CSS compressed, plus the font files the
    page uses; images excluded) and Lighthouse 95+ in all four categories on
    Home, About and the newest Money, Moved issue. Every other page's weight is
    listed as a warning if it's over.
13. Every archived piece and the bio match their files in `content/` word for
    word, and every source is kept.

Lighthouse needs Google Chrome and is fetched with `npx` the first time (pinned
in `scripts/check.mjs`). Without network, run `npm run check -- --skip-lighthouse`.
`--skip-clone` skips check 1.

## Dependencies and costs

| What | Why | Cost |
|---|---|---|
| [`marked`](https://github.com/markedjs/marked) 18.4.0 | Markdown to HTML | $0, MIT, no dependencies of its own |
| [`yaml`](https://github.com/eemeli/yaml) 2.9.1 | Front matter (the YAML between `---` lines) | $0, ISC, no dependencies of its own |
| IBM Plex Sans, Sans Condensed and Mono | Brand fonts, self-hosted in `static/fonts/` | $0, SIL Open Font License 1.1 (`static/fonts/LICENSE.txt`) |
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) 13.7.0 | Check 12 only. Fetched by `npx` when `npm run check` runs; not installed with the site | $0, Apache-2.0 |
| Google Chrome (already on the laptop) | Lighthouse, and `npm run share-image` | $0 |

The font files are IBM's own Latin1 WOFF2 files, unmodified, copied from the
npm packages `@ibm/plex-sans` 2.0.0, `@ibm/plex-sans-condensed` 3.0.0 and
`@ibm/plex-mono` 2.5.0. Those packages are not dependencies of this repo.

Four files: Sans Regular and SemiBold, Sans Condensed SemiBold, Mono Regular.
There is deliberately no italic file. The browser slants the regular face for
italic text, which keeps the newsletter pages (the only ones with both bold and
italic) under the 100 KB page-weight target.

Everything else (the build, the templates, the dev server, the checks) is
in-house code. The built site itself needs none of the tools above.

## Where things are

```
content/site.md          name, positioning, bio texts, email, social links, page titles
content/career.md        career timeline and education
content/writing/         one folder per piece: <date>-<slug>/index.md (+ images)
content/projects/        one folder per project
templates/               HTML templates (JavaScript template literals)
static/                  copied as-is into dist/: fonts, CSS, favicon, share image, headshot
build.mjs                reads content/, applies templates/, writes dist/
scripts/dev.mjs          local preview server (uses scripts/serve.mjs)
scripts/check.mjs        npm run check
scripts/share-image.*    renders static/share.png
docs/                    the spec
```

The contact email lives in one place, `content/site.md`.

The build also writes `feed.xml` (all writing, full text), `money-moved/feed.xml`
(the newsletter only), `sitemap.xml`, `robots.txt`, `llms.txt` (a short summary
for AI assistants) and `andrii-barabash.vcf`.

## Adding a piece

1. Make a folder `content/writing/<YYYY-MM-DD>-<slug>/`. The slug becomes the
   URL: `/writing/<slug>/`. Never change it after publishing.
2. Put the text in `index.md`, word for word, under front matter with `title`,
   `description` (the meta description, written by hand), `date`, `type`
   (`newsletter`, `build-note` or `post`) and `original` (the LinkedIn URL).
   Newsletter issues also have `series: Money, Moved` and `issue: <number>`.
   Posts list their first-comment links under `sources:`.
3. Images go in the same folder. A `cover.png` is shown at the top and used as
   the piece's share image; it needs no other setup.
4. `npm run check`, then commit.

## Headshot

`static/andrii-barabash.jpg` (800 × 800, sRGB, no camera or location data) is
the LinkedIn profile photo, added 2026-12-05. The About page shows it with a
download link for press, prints it small beside the name, and the Person
structured data uses it. To replace it, save a new JPEG under the same name;
the build reads its size from the file.

## Share image

`static/share.png` (1200 × 630) is the image social sites show for every page
without its own cover. It repeats the home headline and the positioning line.
After changing either, run `npm run share-image` to render
`scripts/share-image.html` again with Chrome, and commit the new PNG.

## Still to add

- **Prototype repo link:** when the repo is public, put its URL in `repo:` in
  `content/projects/stablecoin-payout-prototype/index.md` and refresh the page
  from the live README. Until then the page says the code is being prepared.
- **Newsletter covers** (optional): `cover.png` next to an issue's `index.md`.
- **Email on the domain** (later, spec 7.4): an address such as
  `hello@andriibarabash.com` forwarded to Gmail would survive a change of email
  provider. It needs an email-forwarding service; several cost $0 a month.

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
