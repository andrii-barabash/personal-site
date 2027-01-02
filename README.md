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
npm test        # unit tests for the watch page's code and files (node:test, no network)
```

`npm run build` fails if any `TODO(Andrii)` is left in the output or an image
has no alt text. `npm run dev` lists leftover TODOs but still serves the site.

## Checks

`npm run check` builds the site and runs the checks from spec section 10, plus
more for the archive, links, trackers and wording:

1. A clean clone of the last commit builds with `npm install` and
   `npm run build`, and two builds are byte-identical.
2. Nothing loads from another host (`src`, stylesheets, fonts, `url()`,
   `@import`), and every page has a Content-Security-Policy.
3. No JavaScript: the only `<script>` elements are JSON-LD data blocks.
4. Every page has a unique title and description, a canonical URL, Open Graph
   tags and one `h1`.
5. JSON-LD parses and has the required fields on Home, About, every piece,
   every tracker (a `Dataset` whose download is a CSV on this site) and every
   answer (an `Article` with `dateModified`).
6. The sitemap lists every page; both feeds are valid Atom with full text;
   `robots.txt`, `llms.txt` and the vCard exist (the vCard has no phone or address);
   the IndexNow key file is at the root (see "Search engines").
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
14. Every link to another site opens in a new tab (`target="_blank"`,
    `rel="noopener"`) and tells screen readers so; no link to this site does.
    The build adds this to every page itself (`newTabForOtherSites` in
    `build.mjs`), so templates and pieces never need to.
15. Every tracker was last checked within 35 days (in New York time), and shows
    the same date on its page, on `/trackers/` and in `llms.txt`. From day 28 it
    warns that the monthly check is due.
16. Each tracker's CSV and `Dataset` match its page, read back from the HTML:
    the same columns, the same rows in the same order, every cell, each row's
    sources and the last-checked date; the `Dataset`'s name, date, columns
    (`variableMeasured`) and sources (`isBasedOn`), and a download link to its
    CSV.
17. No page offers Andrii as a speaker or guest ("available to speak",
    "invite me", "speaking inquiries" and the like). Andrii lifts this himself
    when he decides to.
18. Every page search engines index has a title of at most 70 characters and a
    description of 110 to 160, so neither is cut off in search results. See
    "Titles and descriptions" below.
22. On the watch page (`/watch/`), every line has a link to its source, a link
    to the change and its dates, and matches `data/watch.json`; that file's
    `generated` time isn't in the future, no source was read later than it, and
    no source holds a value it never read. Every dated item and every proposal
    has a source link and the day it was read; no date in the two hand-kept
    lists is malformed; each count of days is right for the day of the build;
    the timeline shows only items that are in the list under it with a source;
    and this week's numbers match the page's own lines and dates. Once there is
    data, the feed, the data file and the CSV exist, carry the page's lines and
    dates, and the home page's number is the page's; before that, none of them
    exists. It warns
    when the data is more than 3 days old. See "Watch page" below. (Checks 19
    to 21 are described at the top of `scripts/check.mjs`.)
19. Nothing gets lost: `/new/` lists every piece, tracker and answer, newest
    first; the home page links every tracker; Writing lists every piece (the
    older newsletter issues through `/money-moved/`); Answers lists every answer
    under one topic; every page's footer links every list, and its menu marks
    the section it belongs to. See "Finding things" below.
20. Reports, trackers, the attack catalog and project pages open with links to
    each of their sections, and no page uses an anchor twice. See "Finding
    things" below.
21. Every table sits in a block with its title and names its rows, so its
    labels stay in view while it scrolls, and no style stops them from
    sticking. See "Tables" below.

Lighthouse needs Google Chrome and is fetched with `npx` the first time (pinned
in `scripts/check.mjs`). Without network, run `npm run check -- --skip-lighthouse`.
`--skip-clone` skips check 1. `--today=YYYY-MM-DD` runs checks 15 and 22 as if
on that day.

The Cloudflare build and the mirror run the checks with `--deploy`: there a
tracker past its 35 days is a warning, not a failure, so a fix to any page can
still go live. Run locally and before a pull request, it fails.

## Dependencies and costs

| What | Why | Cost |
|---|---|---|
| [`marked`](https://github.com/markedjs/marked) 18.4.0 | Markdown to HTML | $0, MIT, no dependencies of its own |
| [`yaml`](https://github.com/eemeli/yaml) 2.9.1 | Front matter (the YAML between `---` lines) | $0, ISC, no dependencies of its own |
| IBM Plex Sans, Sans Condensed and Mono | Brand fonts, self-hosted in `static/fonts/` | $0, SIL Open Font License 1.1 (`static/fonts/LICENSE.txt`) |
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) 13.7.0 | Check 12 only. Fetched by `npx` when `npm run check` runs; not installed with the site | $0, Apache-2.0 |
| Google Chrome (already on the laptop) | Lighthouse, and `npm run share-image` | $0 |
| Cloudflare Pages, free plan | Primary host, and DNS for the domain | $0 a month |
| GitHub Pages | Mirror (backup host) | $0 a month on a public repo |
| [IndexNow](https://www.indexnow.org/) | Tells Bing and other search engines which pages changed, after each deploy | $0, no account |
| GitHub Actions and `pdftotext` (Ubuntu's `poppler-utils`) | The weekly source check (see [Source watch](#source-watch)) | $0 a month on a public repo |
| GitHub Actions, GitHub's REST API, the IETF Datatracker's public API and arXiv's public API (one request a day) | The daily read for the watch page (see [Watch page](#watch-page)); no account, the job's own read-only token | $0 a month on a public repo |
| Cloudflare Pages Functions, free plan, and Cloudflare's public DNS-over-HTTPS resolver (`cloudflare-dns.com`) | The seller check (see [Seller check](#seller-check)): one function, called only for that page | $0 a month; the free plan allows 100,000 function requests a day |
| `andriibarabash.com` at Squarespace Domains | The domain | The yearly renewal fee Andrii already pays |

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
content/site.md          name, positioning, bio texts (the About bio, the press bio in two
                         lengths and its three topics), email, social links, page titles
content/career.md        career timeline and education
content/writing/         one folder per piece: <date>-<slug>/index.md (+ images)
content/trackers/        one folder per tracker: <slug>/index.md and share.png
content/answers/         one folder per answer page: <slug>/index.md and share.png
content/attacks/         the attack catalog: index.md
content/projects/        one folder per project
templates/               HTML templates (JavaScript template literals)
static/                  copied as-is into dist/: fonts, CSS, favicon, share image, headshot, IndexNow key
build.mjs                reads content/, applies templates/, writes dist/
scripts/dev.mjs          local preview server (uses scripts/serve.mjs)
scripts/check.mjs        npm run check
scripts/share-image.*    renders static/share.png and each tracker's and answer's share.png
scripts/png-text.mjs     the title stored inside those images, which the build checks
scripts/indexnow.mjs     tells search engines which pages a deploy changed
scripts/source-watch.mjs the weekly check of every source the trackers cite
scripts/watch.mjs        the daily read behind /watch/; writes data/watch.json
scripts/watch-lists.mjs  reads and checks the two hand-kept lists below
data/watch.json          what that read last found (absent until the first reading is committed)
data/watch-dates.json    hand-kept: the dates that are coming, each with its source
data/watch-proposals.json hand-kept: the pull requests and issues to watch
templates/watch-files.mjs the watch page's feed, data file and CSV
test/                    unit tests (npm test)
deploy/cloudflare/       Cloudflare Pages response headers (_headers)
.github/workflows/       the GitHub Pages mirror, the IndexNow ping, the weekly source check
                         and the daily read for the watch page
docs/                    the spec
```

The contact email lives in one place, `content/site.md`.

The build also writes `feed.xml` (all writing, full text), `money-moved/feed.xml`
(the newsletter only), `sitemap.xml`, `robots.txt`, `llms.txt` (a short summary
for AI assistants), `andrii-barabash.vcf` and each tracker's CSV.

## Finding things

Five lists lead to every page. The build makes them from the content, so a new
piece or tracker needs no extra step; a new answer needs a topic:

- **New** (`/new/`): every piece, tracker and answer on the day it came out,
  every change to a tracker and every dated correction, newest first. A
  tracker's entries come from its `## What changed` list: each date there is one
  entry, with its first sentence as the note, so start with the change itself
  ("Added: two PayPal rows."). The oldest date is the day the tracker was new.
  Days that only say "No change to the table" are left out. A correction is a
  line that starts `*Correction, December 26, 2026:` in the piece.
- **Home**: the five newest pieces and trackers, then every tracker with the day
  it last changed. Updates, corrections and answers are on `/new/` only, so
  small changes don't push new work off the page.
- **Writing** (`/writing/`): grouped by kind (reports, Money, Moved, build notes,
  posts), each group newest first. It shows the three newest issues;
  `/money-moved/` lists them all. A report links to its tracker.
- **Answers** (`/answers/`): grouped by topic, in the order set under
  `answer_topics` in `content/site.md`. Add a new answer's folder name to one
  topic; the build stops if an answer has none or two. A topic's `id` is its
  anchor, so never change it.
- **Projects** (`/projects/`): a project with `tests: true` in its front matter
  shows the attack catalog and the build notes, there and on its own page.

The menu marks the section a page belongs to (`SECTION_OF` in
`templates/layout.mjs` places `/money-moved/` under Writing and `/attacks/` under
Projects). The footer links every list.

Reports, trackers, the attack catalog and project pages (`contents: true` in
`build.mjs`) open with "On this page": links to every section and, where a table
is split into groups, to each group. The build makes the links and their anchors
from the headings (`templates/contents.mjs`). A heading with a colon goes by the
words before it, so "US law: what Regulation E says" is "US law", `#us-law`.
Rewording those words changes the anchor and breaks links people have saved.
The feeds and `llms.txt` don't carry the links.

## Tables

Every table keeps its labels in view while it scrolls, with CSS alone:

- On a wide screen (72em and up) the table's title and its column names stay at
  the top of the screen.
- On a narrower one the rows are stacked and every value already carries its
  column's name, so the title and the name of the row stay instead.
- On very short screens (under 30em, such as a phone on its side) and in print,
  nothing sticks.

Nothing to add in a piece or a tracker: write the title as a heading (`##` or
`###`, at most 90 characters) with one table under it. `labelledTables` in
`templates/writing.mjs` puts the two in a block and names the rows from the bold
words in their first cell (a row with a blank first cell belongs to the one above
it, and only the title stays); the styles are under "Tables stay labelled" in
`static/css/site.css`. The block carries the anchor, not the heading, so a link
to a table works while its title is stuck.

## Titles and descriptions

A page's `<title>` is its front matter `title` followed by " | Andrii Barabash".
When that comes to more than 70 characters, add `title_tag` to the front matter:
the whole `<title>`, written by hand (usually the title alone, or a shorter form
of it). The page's `h1`, feeds and share image keep `title`. `description` is
the meta description, 110 to 160 characters. Check 18 fails on anything longer
or shorter. The pages in `content/site.md` (Home, About and the lists) set their
titles there.

## Trackers

A tracker is a table kept up to date: `/trackers/<slug>/`, listed on
`/trackers/` and in the menu. Its file is `content/trackers/<slug>/index.md`,
with front matter `title`, `description` (the meta description), `summary` (the
line on `/trackers/` and in `llms.txt`), `first_published`, `last_checked` and,
when it grew out of a report, `report` (that report's slug; the report's page
then links to the tracker). `read_more` is optional: the site paths of the
pieces behind the table, shown as "Read more" at the end, and each of those
pieces links back to the tracker. The text is written like a report's: tables under
`###` headings, the product (or bank) in bold in each row's first cell with its
scope in brackets after it, notes for sources, and the change log under
`## What changed`, newest date first.

The build makes three things from that one file, so they can't disagree:

- the page, laid out like a report, with the last-checked date, a CSV link and
  a one-line way to cite it and its license at the top;
- the CSV, `/trackers/<slug>/<slug>.csv`: one row per table row, with the
  table's heading as `Group`, the first column (`Product`, `Bank`) and its scope
  apart, every column as plain text, the row's source links and the
  last-checked date (a row added after the last full check has the day its
  sources were read, from "read December 26, 2026" in its notes);
- `Dataset` structured data, with the CSV as its download and every source
  as `isBasedOn`, and CC BY 4.0 as its `license`.

The table and its CSV are under CC BY 4.0 (`TRACKER_LICENSE` in
`templates/trackers.mjs`), stated in one line under the citation. The text
around the table isn't covered.

Links to other pages on the site are written from the root (`/answers/...`)
and made relative by the build.

Each month: re-read every source, compare every cell with it, fix what
changed, add a dated entry under `## What changed` (corrections, changes and
moved sources, or "No change to the table"), set `last_checked` to the day of the
check, then `npm run check` and a pull request.

A new tracker also needs its share image: see [Share image](#share-image).

### Source watch

Between the monthly checks, `.github/workflows/source-watch.yml` re-reads every
source the trackers cite, every Sunday at 08:17 UTC (added 2026-12-17, $0):

- `scripts/source-watch.mjs` takes each link from the trackers' notes, fetches
  it, turns it into plain text (`pdftotext` for PDFs; a file on GitHub is read
  as the raw file) and compares it with the copy from the last successful run,
  which is that run's `source-texts` artifact (kept 90 days).
- A source whose text changed gets an issue labelled `source-watch`, titled
  "Source changed: <the note's text>", with the lines that went and the lines
  that are new. If that issue is still open, the next change is added to it as
  a comment. Close it once the tracker matches the source again (with a dated
  entry under `## What changed`), or with a note if the change doesn't touch
  the tracker.
- The issue "Source watch: weekly report" is rewritten by every run: what
  changed, what couldn't be fetched (some banks' sites refuse GitHub's
  servers; those stay on the monthly read by hand) and what was read for the
  first time.
- Every quoted passage a tracker shows above its `## What changed` heading is
  looked for, word for word, in the text fetched in that run from the sources
  its table cell or line cites (added 2027-01-01). The weekly report lists the
  passages found, not found and not checked. Quotes, ligatures, hyphens and
  line breaks are folded before comparing, since a PDF's text breaks words up.
  "Not found" is a reason to read the source, not proof that it changed.
- A source that can't be fetched keeps its last good copy, so the next run
  still has something to compare with.
- Nothing on the site changes, and nothing is committed.

To run it now: Actions → Source watch → Run workflow. To try it without filing
issues: `node scripts/source-watch.mjs <last run's folder> <new folder> --dry-run`
(it reads `content/trackers/`; needs `pdftotext` for PDFs).

### Watch page

`/watch/`, "Agent payments: what changed", is a dashboard of the documents the
trackers rest on (added 2026-12-26, $0). From the top: three numbers for this
week, the dates that are coming, the open proposals, and the last change to
each specification document. The build renders it from `data/watch.json` and
two hand-kept lists; the page has no script.

- **What the collector reads.** `scripts/watch.mjs` takes the links from the
  trackers' notes, with the same code as the source watch. Two kinds have a
  signal that means something, and only those are read:
  - a file in a public GitHub repository (a note whose link is a
    `github.com/<owner>/<repo>/blob/<branch>/<path>` URL): the last commit that
    touched the file, from GitHub's REST API, and the file's own version line.
    One request per file, and one more for the content when the commit is new;
  - an IETF draft (a `datatracker.ietf.org` or `ietf.org` link to a `draft-...`
    name): the current revision, its date, its state and, when the reply
    carries one, the day the draft expires, from the Datatracker's `doc.json`.
    One request per draft.

  It also reads each pull request and issue in `data/watch-proposals.json`:
  its state (open, merged or closed), its title and the day of its last
  activity, from GitHub's REST API. One request each, after the sources.
- **The two hand-kept lists.** A person writes them, and they change only
  through a reviewed pull request, like any other content. The daily job never
  writes them.
  - `data/watch-dates.json`, "Dates that are coming". Each item has an `id`,
    the `date` (`YYYY-MM-DD`), a `short` label for the timeline (32 characters
    at most), `what` happens in one plain sentence, `who` it concerns, and one
    or more `sources`, each with a `label`, an https `url` and `read`, the day
    the source was read. `tracker` (a folder name in `content/trackers/`) and
    `row` (a row's name or its code, such as `B2`) are optional. When two
    sources give different dates for one event, each source carries its own
    `date` and the item's `date` is the earlier one; the page lists it once,
    with both dates and both sources, and says they differ. A sentence may
    quote at most 14 words. Add a date only from a source you can link.
  - `data/watch-proposals.json`, "Open proposals to watch". Each item has the
    `url` of a GitHub pull request or issue, `what` it would change in one
    plain sentence, `read` (the day you read the proposal to write that
    sentence), and optionally `tracker` and `row`. Take an item off the list
    once the tracker reflects how it ended.

  An item may name a tracker that isn't on the site yet: the page shows it
  without the link. An item that names a row its tracker doesn't have stops
  the build. So does a missing source, a malformed date or an unknown field.
- **This week.** Three numbers, each followed by what it counts and the dates
  of its window: the documents whose last change falls in the 7 days up to the
  last reading (that UTC day and the six before it), the IETF drafts among
  them, and the dated items from the day of the build to 30 days after it.
  They count documents and dates, nothing else. When there is no data file, or
  it is more than 3 days older than the build, the page shows a sentence
  instead of numbers.
- **Dates that are coming.** The hand-kept dates, plus the expiry date of each
  cited draft, which code reads (shown only while the Datatracker gives the
  draft's state as Active or Expired). The next 90 days are drawn as a
  timeline, an inline SVG made by the build, with the day of the build marked;
  under 72em wide the list under it takes its place. The list shows the date
  first and then a count such as "in 19 days as of Dec 26, 2026". The count is
  worked out on the UTC day of the build and names that day, so it is still
  true on later days. A date that has passed moves to "Passed in the last 30
  days" and then leaves the page; delete it from the file when convenient.
  The build takes its day from the clock; `WATCH_TODAY=YYYY-MM-DD npm run
  build` sets it.
- **Specification changes.** One line per document, sorted by the date of the
  last change, newest first, and by nothing else: the note's label (without
  the day it was read and the section it points to), the repository and path,
  the version line if the file has one, the commit's title as a quotation (its
  author's words, cut at 100 characters, never reworded), the date, links to
  the document and to the commit or revision, and the trackers and rows that
  cite it. For a draft it says whether the revision the trackers cite is still
  the latest. The label, the links and the trackers always come from the
  trackers as they are in the build; only what was read comes from the data
  file.
- **What it leaves out.** Every other source: developer pages, bank PDFs,
  company pages, a repository's front page, RFCs, and pull requests that
  aren't on the hand-kept list. The page counts them in one sentence and says
  they are re-read by hand each month. They stay with the source watch and the
  monthly check. A version is recorded only from a short list of forms near
  the top of a file (front matter `version:` or `status:`, a "Version:" or
  "Status:" line, a data file's `version:`, a "v0.2" in the title); a file
  with none shows none.
- **It fails closed.** A source or a proposal that can't be read keeps the
  entry of its last good read, marked `ok: false` with `last_read` at that
  read, and the page shows that state with the words "Could not be read
  today". A source that was never read has no values and is listed apart,
  under "Not read yet"; a proposal that was never read shows its link and its
  sentence and says its state has not been read. No value is ever guessed: a
  reply for another number, a pull request where the link says issue, a closed
  pull request that doesn't say whether it was merged, or an expiry date that
  isn't a real day after the revision's own, is not used. Once GitHub says the
  rate limit is used up, the run stops asking it, and the rest keep their last
  state.
- **What a source returns is data.** A commit title, a version line or the
  title of a pull request is stored as written, escaped on the page, and never
  acted on. Links are built from the tracker's own URL, the commit id and the
  hand-kept link, not taken from a reply. A quoted title goes through the
  site's wording checks like any other text: one that trips them fails the
  job's checks, and that run's data is not published.
- **The daily job commits one file** (turned on by Andrii on 2026-12-27).
  `.github/workflows/watch.yml` is set for 02:41 UTC every day: 9:41 pm in New
  York in winter, 10:41 pm in summer. GitHub starts scheduled runs late (the
  first three in this repository began 6 to 7 hours after their time), so the
  evening start leaves room before 9:00. The job reads the sources, writes
  `data/watch.json` with a summary of what changed since the file in the
  repository (documents, expiry dates and proposals), uploads the file as the
  run's `watch-data` artifact (kept 30 days), and runs the tests, the build
  and the checks on that data. Only then may it commit, and the commit is the
  one exception to "nothing reaches main without Andrii's merge":
  - it commits `data/watch.json` and nothing else; if any other file changed,
    the step fails and nothing is committed;
  - a failed test, build or check stops the job before the commit;
  - a run started by hand never commits;
  - it never commits between 9:00 and 17:00 on a weekday in New York: a run
    GitHub starts that late leaves the file for the next day.

  A push made with the job's own token doesn't start other workflows.
  Cloudflare Pages builds from the push itself. The GitHub Pages mirror runs
  after the job through a `workflow_run` trigger. IndexNow is not pinged for
  these commits. To turn the commit off again, delete the step and set
  `contents: read`.
- **My own trackers and tests** (added 2026-12-27, $0). A section near the
  end of `/watch/`, made at build time from the site's own pages and nothing
  else (`ownView` in `templates/watch.mjs`): each tracker with its number of
  rows, the day of its last check, how long before the build that was, and
  how many of its sources this page reads and how many changed since; and the
  attack catalog's count, how many entries describe a fix, how many say what
  is still open, and the newest entry. It counts only published attacks, so
  it is as current as `/attacks/` is. The data file carries it as
  `my_own_work`. Check 22: every tracker is listed once with its own page's
  date and the counts worked out from the notes and the data, and the
  catalog's count and newest entry are `/attacks/`'s. Tests:
  `test/watch-own.test.mjs`.
- **Research the trackers cite** (added 2026-12-27, $0). A tracker note that
  links to a paper on arXiv (`arxiv.org/abs/<number>`, with or without a
  version) puts that paper on the list. Once a day the job asks arXiv's public
  API for all of them in one request (`export.arxiv.org/api/query?id_list=...`)
  and keeps three things per paper under `papers` in `data/watch.json`: the
  number of the current version, the day that version is dated and the day of
  the first one. Titles and abstracts are not kept: the page shows the title
  my tracker's note gives. A paper the reply leaves out, or whose entry makes
  no sense (version 1 with two dates, a version dated before the first), keeps
  the last version that was read and is marked as not read today; a paper never
  read shows no version. The page lists them newest version first under
  "Research the trackers cite", says when a note still names an older version
  ("arXiv 2605.11781 v1" in the note, or `v1` in its link), and a paper whose
  current version is dated after a tracker read it goes into "Changed since a
  tracker read it" by the rule below. The feed and the data file carry the
  papers; the CSV stays the documents. Papers are not counted in "this week"
  or in the number of documents. Check 22: every cited paper is on the page
  once, with the data file's version and days, a link to the paper and to that
  version, and nothing else from outside. Tests: `test/watch-papers.test.mjs`.
  arXiv could not be reached where this was built, so the reply's shape is
  tested from a saved example; read the first run's summary ("Papers on
  arXiv").
- **Changed since a tracker read it** (added 2026-12-27, $0). Every tracker
  note says when its source was read ("read Dec 25, 2026"), and the data file
  says when each document last changed. `scripts/watch.mjs` reads the day from
  each note (`readDay`, `readDays`); where a note gives none, the tracker's
  `last_checked` stands in, and the page says so. Several notes for one
  document: the earliest day. A document is listed when its last change is
  dated after that day; a change on the same day is not counted, because a
  note doesn't give the time. The list is on `/watch/` under "This week", each
  tracker's own page carries one line ("9 of this page's sources are files or
  drafts that code reads every day. 2 have changed since they were read for
  this page"), and the feed, the data file and the CSV carry the same flag. A
  changed file doesn't mean a quoted line changed: it means the row is due a
  second reading. To clear a flag, re-read the document for that row and
  update the day in its note. Check 22 works the list out again from the notes
  and the data file and compares it with the page, each tracker's line and the
  data file.
- **Three files for readers who don't visit the page** (added 2026-12-26,
  `templates/watch-files.mjs`, $0). The build writes them from the same view
  the page is made from, so they can't say anything the page doesn't:
  - `/watch/feed.xml`, an Atom feed: one entry per document for its last
    change, and one per proposal whose state has been read. An entry's id
    carries the commit, the revision or the state, so a feed reader shows a new
    entry when one of them changes and nothing when a run finds no change.
  - `/watch/watch.json`: everything the page shows, as data, with the citation
    line and the license.
  - `/watch/watch.csv`: the documents, one row each, in the page's order. A
    quoted title or version line sits inside curly quotation marks, so a cell
    with somebody else's words never starts with `=`, `+`, `-` or `@`, which a
    spreadsheet would read as a formula.

  The page links to all three, says how to cite it and names the license: the
  data file and the CSV are under CC BY 4.0, like the trackers' tables; the
  titles and version lines they quote are their authors' own words and are not
  covered. The home page carries one line under its list of trackers with this
  week's first number, or a plain link when the data is too old to count from.
  `llms.txt` lists the feed and the two data files. Check 22 compares all of
  this with the page.
- **Until a data file is committed**, the page says "No data yet", is marked
  `noindex`, has no feed, data file or CSV, and the sitemap, `llms.txt`, the
  footer, the home page and `/trackers/` leave it out. It already shows the hand-kept dates and the proposals, without any
  state. With a data file they all list it.

To run it now: Actions → Watch page → Run workflow. To try it locally:
`node scripts/watch.mjs --dry-run` prints the data file and the summary and
writes nothing (`--trackers <folder>` reads another set of trackers,
`--proposals <file>` another list of proposals, `--previous <file>` compares
with an earlier data file). Without `GITHUB_TOKEN` GitHub allows 60 requests
an hour, fewer than a full first run needs; with the job's token it allows
1,000.

## Answers

An answer page takes one question people ask and answers it at
`/answers/<slug>/`, listed on `/answers/` and in `llms.txt`. Its file is
`content/answers/<slug>/index.md`, with front matter `title` (the question),
`description`, `published`, `last_checked` and `read_more` (the site paths of
the pieces and trackers behind it, shown as "Read more"; each piece there links
back to the answer). Give a new answer a topic: add its folder name under
`answer_topics` in `content/site.md`. A new answer, or a new title, needs its
share image made again: see [Share image](#share-image).

The first paragraph is the answer, 40 to 60 words, so it can be quoted on its
own; the build fails if it's shorter or longer. Then `## The evidence`, each
point linking to the company's or regulator's own page, and `## My view`, taken
from what Andrii has already published. Use only facts from his published
pieces or re-read at the source, and set `last_checked` to the day of that
reading. Links to this site are written from the root (`/writing/<slug>/`);
the page template makes them work from the page.

## Attacks

`/attacks/` lists every attack Andrii has published against his own payout
prototype, newest first, and `llms.txt` links each one. The entries are in the
front matter of `content/attacks/index.md`; its body is the introduction, and
`updated` is the date shown on the page.

Each attack has an `id`, which is its anchor (`/attacks/#<id>`). Once published,
an id never changes, because other sites may link to it. Each attack also has:
- `title`, `published` (the date of the note it comes from) and `summary`, one
  sentence for `llms.txt`;
- `source`, either a piece on this site by path (`/writing/<slug>/`) or the full
  URL of the published note together with `source_title`;
- `asked_by`, `question` and `test`;
- either `before` and `after` (what the fix changed) or `result` (when nothing
  was fixed), and optionally `open` (what's still missing).

The build fails if a field is missing, an id is used twice or the list isn't
newest first. Everything in an entry comes from the published note. Name whoever
asked only with their consent; otherwise write "A reader". Never link the
prototype's code.

## Adding a piece

1. Make a folder `content/writing/<YYYY-MM-DD>-<slug>/`. The slug becomes the
   URL: `/writing/<slug>/`. Never change it after publishing.
2. Put the text in `index.md`, word for word, under front matter with `title`,
   `description` (the meta description, written by hand), `date`, `type`
   (`newsletter`, `build-note`, `post` or `report`) and `original` (the LinkedIn
   URL). Newsletter issues also have `series: Money, Moved` and `issue: <number>`.
   Posts list their first-comment links under `sources:`.
   A `report` is first published here, so it has no `original`. It cites its
   sources as notes, in Markdown's footnote form: `[^id]` where a source backs
   the text (in a table, in the row's first cell), and `[^id]: Label: URL` on a
   line of its own under `## Sources`. The build numbers the notes in the order
   they are defined and fails on a note that is cited but not defined, or the
   other way round.
3. Images go in the same folder. A `cover.png` is shown at the top and used as
   the piece's share image; it needs no other setup.
4. Add the piece's path (`/writing/<slug>/`) to the `read_more` of the tracker
   or answer it supports. Every piece ends with "Kept up to date", a list of
   the trackers and answers that list it and the attack catalog when an attack
   comes from it, and the build fails on a piece that nothing lists.
5. `npm run check`, then commit.

Every page sits in one frame, 88rem wide at most and centred on very wide
screens. The site name, the menu and the footer span the frame, and the text is
one column about 65 characters wide at its left edge, so the name and the titles
stay in the same place from page to page. The page always keeps room for a
scrollbar, so nothing shifts between pages that scroll and pages that don't.

A report is laid out like a paper. From 72em (1152 px) up, its sections with
tables use the whole frame, so no table scrolls and every table's columns line
up; its text keeps the same column as every other page. Each
row's notes sit in a "Sources" column at its right end, level with the row,
and the full numbered list stays under `## Sources`. On narrower screens it is
one column and each table row is stacked, every value under its column's name.
The layout comes from the Markdown's `##` headings (`reportArticle` in
`templates/writing.mjs`), so a new report needs no setup.

## Headshot

`static/andrii-barabash.jpg` (800 × 800, sRGB, no camera or location data) is
the LinkedIn profile photo, added 2026-12-05. The About page shows it with a
download link for press, prints it small beside the name, and the Person
structured data uses it. To replace it, save a new JPEG under the same name;
the build reads its size from the file.

## Share image

`static/share.png` (1200 × 630) is the image social sites show for every page
without an image of its own. It repeats the home headline and the positioning
line.

Each tracker and answer has its own `share.png` next to its `index.md`, in the
same style: what the page is ("Tracker" or "Answer") in blue mono, its title,
and the name in plain text beside the domain. The title shrinks to fit. Each image stores the text it shows, and the build fails
if one is missing or its title is out of date.

`npm run share-image` renders all of them again with Chrome (the default from
`scripts/share-image.html`). Run it after changing the headline or the
positioning line, adding a tracker or an answer, or changing one's title, and
commit the new PNGs. Rendering the same text gives the same file.

## Seller check

`/tools/check-a-seller/` is the one page a server writes. A visitor pastes the
address of an API that charges over x402; the page shows what the seller's
payment request asks for and whether the seller's DNS lists the payout address.

| Part | Where | What it does |
|---|---|---|
| The rules | `lib/seller-check.mjs` | Pure code, no network: which addresses are read, how a payment request is found and described, how DNS payout records are matched, and the result's HTML. Tested in `test/seller-check.test.mjs` |
| The page | `templates/tools.mjs` | The form and the explanation, built like any other page. Two markers in it are where the function puts the result and the pasted address |
| The function | `functions/tools/check-a-seller/index.js` | A Cloudflare Pages Function. Fetches the built page from the site's own files, runs the check, fills in the result, and sends its own security headers (the `_headers` file does not reach a function's answer) |
| The check | check 23 in `scripts/check.mjs` | One GET form to its own page, one address field, no script; only this page may let a form send; the function's policy matches the page's; the function follows no redirect and sends no payment header |

What the function will fetch: one `https://` address on a public host name
(no IP addresses, no `localhost`, no internal names), the standard port, GET
only, no redirects followed, 5 seconds, 64 KB. Then one DNS-over-HTTPS question
for `_x402-payto.<host>`. Nothing is stored.

Cloudflare picks up the `functions/` folder on its own during the Pages build.
The mirror on GitHub Pages has no functions: the page shows there, and
submitting the form changes nothing.

To try it locally with a made-up seller, run the tests: the last four call the
function with a fake network. `npm run dev` serves the page without the function.

One setting lives in the Cloudflare dashboard, not in this repo: a rate-limit
rule on `/tools/check-a-seller/` (Security, WAF, Rate limiting rules; the free
plan includes one rule).

## Hosting

**Primary: Cloudflare Pages.** The Pages project builds from this repo's
`main` branch. Its settings:

| Setting | Value |
|---|---|
| Project name | `andriibarabash` (so the default address is `andriibarabash.pages.dev`) |
| Production branch | `main` |
| Framework preset | None |
| Build command | `npm run build:cloudflare` |
| Build output directory | `dist` |
| Node version | 24, read from `.nvmrc` |
| Custom domains | `andriibarabash.com` and `www.andriibarabash.com` |
| Access to GitHub | the "Cloudflare Workers and Pages" GitHub app, installed on this repo only (change or revoke it on GitHub: Settings → Applications) |

Set up on 2026-12-05. The default address, https://andriibarabash.pages.dev,
keeps working next to the custom domains.

`npm run build:cloudflare` runs `npm run check` (without Lighthouse and the
clean-clone test, which need Chrome and Git history), so **a failing check
stops the deploy** and the live site stays as it was. Then it copies
`deploy/cloudflare/_headers` into `dist/`: HTTPS only (HSTS), the same
Content-Security-Policy as the pages' meta tag plus `frame-ancestors 'none'`,
and long caching for the font files. That file is the only Cloudflare-specific
piece; the build itself is host-neutral. Pushes to other branches get a
preview address and never touch the live site.

**Mirror: GitHub Pages**, at https://andrii-barabash.github.io/personal-site/.
On every push to `main`, `.github/workflows/mirror.yml` runs the same checks
and publishes `dist/` there. (Free GitHub Pages needs a public repo, which is
why this repo is public.) The mirror's pages keep their canonical URL on
`andriibarabash.com`, so search engines treat the domain as the original. The
workflow builds with `BASE_PATH` set to the subfolder GitHub serves the site
from, so the 404 page's links work there too; every other link is relative
and works anywhere.

## DNS

Cloudflare runs the domain's DNS since 2026-12-05 (before that, Wix did).
Cloudflare Pages can serve the bare domain (`andriibarabash.com`, not only
`www.`) only when Cloudflare runs the DNS. The registrar stays Squarespace
Domains.

| Name | Type | Value | Note |
|---|---|---|---|
| (nameservers, at Squarespace) | NS | `cosmin.ns.cloudflare.com`, `natasha.ns.cloudflare.com` | replaced `ns8.wixdns.net` and `ns9.wixdns.net` |
| `andriibarabash.com` | CNAME | `andriibarabash.pages.dev` | added by Pages when the custom domain was added; proxied |
| `www.andriibarabash.com` | CNAME | `andriibarabash.pages.dev` | the same; must stay proxied, so the redirect rule below can send it to the bare domain |
| `andriibarabash.com` | TXT | `v=spf1 -all` | the domain sends no email, so no one can send as it |
| `_dmarc.andriibarabash.com` | TXT | `v=DMARC1; p=reject;` | the same reason; change both if email on the domain is added |
| `andriibarabash.com` | TXT | `google-site-verification=4orGzDpJJxedeXt3sbGYJbt4HMMt7U4-OD8mxuMnwjU` | proves ownership to Google Search Console; deleting it removes the verification |
| `e43e5997aabc9bd9f50e44472df6e4ef.andriibarabash.com` | CNAME | `verify.bing.com` | proves ownership to Bing Webmaster Tools; **DNS only** (not proxied), or Bing can't see it |

The Cloudflare zone is on the Free plan. Its records were entered by hand, so
none of the old Wix records came across. Settings changed from Cloudflare's
defaults, so that visitors get exactly the files the build writes:

- **Email Address Obfuscation: off** (Security → Settings). When on, it
  replaces the email address on Home, About and Contact with
  "[email protected]" plus a decoding script, and the site's
  Content-Security-Policy blocks every script, so visitors would see neither
  the address nor a working mailto link.
- **Bot Preference Sync: off**, so Cloudflare doesn't add its own lines to
  `robots.txt`.
- **Redirect rule "Redirect www to the bare domain"** (Rules → Redirect
  Rules, set up 2026-12-11; the Free plan allows 10): when the hostname equals
  `www.andriibarabash.com`, a 301 to
  `concat("https://andriibarabash.com", http.request.uri.path)`, with the query
  string kept. `http://www.` goes straight to the bare domain in one hop.
  Keep the `www` record and the Pages custom domain: the rule only runs on a
  proxied hostname. To check it:
  `curl -sI https://www.andriibarabash.com/about/` shows `301` and
  `location: https://andriibarabash.com/about/`.

The AI-crawler settings stay at Cloudflare's default, Allow, which matches
`robots.txt` and `llms.txt`. To confirm the live site still matches the build,
compare a page: `curl -s https://andriibarabash.com/contact/ | diff - dist/contact/index.html`
after `npm run build` prints nothing.

## Runbooks

### Publish a change

1. Edit the files, then `npm run check`.
2. Commit and push to `main`. Cloudflare builds and deploys in about a minute.
3. Open https://andriibarabash.com and look at the change.

To undo a bad deploy: Cloudflare dashboard → Workers & Pages →
`andriibarabash` → Deployments → an earlier deployment → **Rollback to this
deployment**. Then fix the repo (`git revert`) so the next push doesn't bring
the problem back.

### Switch to the mirror (Cloudflare Pages is down)

1. Check that the mirror works at its default address, and that the problem
   is Cloudflare Pages (`andriibarabash.pages.dev` fails too).
2. In this repo on GitHub: Settings → Pages → Custom domain: enter
   `andriibarabash.com` and save. Then Actions → Mirror on GitHub Pages →
   Run workflow, so the 404 page drops the `/personal-site` subfolder.
3. In Cloudflare DNS, delete the two CNAME records above and add GitHub's,
   all set to **DNS only** (grey cloud):
   `andriibarabash.com` A `185.199.108.153`, `185.199.109.153`,
   `185.199.110.153`, `185.199.111.153`;
   AAAA `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`,
   `2606:50c0:8003::153`; `www` CNAME `andrii-barabash.github.io`.
4. Wait until GitHub's Pages settings say the DNS check passed and the
   certificate is ready (minutes to an hour), then tick **Enforce HTTPS**.
5. Open https://andriibarabash.com and https://www.andriibarabash.com. To go
   back later: restore the two CNAME records, remove the custom domain on
   GitHub, and run the workflow again.

If Cloudflare is down as a whole, its DNS is down too. Then do step 3 at
Squarespace instead: Domains → `andriibarabash.com` → DNS → switch the
nameservers back to Squarespace's own and add the same GitHub records there.
Nameserver changes can take a few hours to reach everyone.

### Rebuild the site from nothing

Everything is in this repo; a laptop with Git and Node 24 is enough.

1. `git clone https://github.com/andrii-barabash/personal-site.git`
2. `cd personal-site && npm install && npm run build`
3. Upload `dist/` to any static host. Cloudflare Pages can take it by drag
   and drop: Workers & Pages → Create → Pages → Upload assets.
4. Point the DNS at that host (see the two sections above).

### Keep the domain

The domain is the one thing that must never be lost.

- Registrar: Squarespace Domains. Registered 2024-06-24, **expires
  2027-06-24**.
- Auto-renew is on (checked at Squarespace on 2026-12-05): it renews on
  **2027-06-09 for $20** a year plus tax. Keep a payment card there that
  won't expire before that date.
- Registrar lock (`clientTransferProhibited`) is on; keep it on. WHOIS
  privacy is on.
- If the domain ever lapses, renew it at Squarespace right away; there is a
  short grace period after the expiry date.

## Search engines

Set up on 2026-12-05, both under Andrii's own sign-in, both $0:

- **Google Search Console:** a Domain property for `andriibarabash.com`
  (covers `www` and `http`), verified by the TXT record above. Sitemap
  submitted: `https://andriibarabash.com/sitemap.xml`.
- **Bing Webmaster Tools:** the site `https://andriibarabash.com/`, verified
  by the CNAME record above, added by hand rather than imported from Google
  (an import would give Microsoft standing access to Search Console). Same
  sitemap submitted.

The site address is also on Andrii's LinkedIn, X and GitHub profiles.

New pages are listed in the sitemap on every build, so nothing needs
resubmitting. To ask Google to crawl a page sooner, use URL Inspection →
Request indexing in Search Console.

**IndexNow** (added 2026-12-11, $0, no account) tells Bing and the other
search engines that use it (Google doesn't) which pages changed, right after
each deploy:

- The key is the name and the content of the one `<key>.txt` file in
  `static/`. The build copies it to the site root, where search engines fetch
  it to confirm the ping comes from this site. Check 6 makes sure it's there.
- After every push to `main`, `.github/workflows/indexnow.yml` builds the site
  as it was before the push and as it is now, and lists the pages that were
  added, changed (any byte of the HTML) or removed. `scripts/indexnow.mjs`
  waits until Cloudflare serves those pages exactly as built (up to 15
  minutes), then sends them to `api.indexnow.org`. The run's log lists what
  was sent and the answer.
- When the key is new, every page in the sitemap is sent once.
- On a pull request the same workflow only prints what it would send.
- The repo is public, so the key is too. Anyone could use it to ask search
  engines to crawl this site's pages, and nothing more. To change the key,
  replace the file in `static/` (the next deploy then sends every page).

To see what a build would send without sending it:
`node scripts/indexnow.mjs <old dist> dist --dry-run`.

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
