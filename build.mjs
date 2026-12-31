// Builds the site: Markdown + front matter in content/ -> static files in dist/.
//
//   node build.mjs               build, and fail if any TODO(Andrii) is left
//   node build.mjs --allow-todo  build anyway (used by `npm run dev` only)
//   BASE_PATH=/personal-site node build.mjs
//                                for a host that serves the site from a subfolder (the
//                                GitHub Pages mirror); only the 404 page needs it
//
// Same input, same output: no timestamps, no randomness, sorted file walks.

import { copyFile, cp, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import { parse as parseYaml } from 'yaml';

import { layout } from './templates/layout.mjs';
import { about, contact, home, notFound, vcard } from './templates/pages.mjs';
import { moneyMoved, piecePage, writingIndex } from './templates/writing.mjs';
import { projectPage, projectsIndex } from './templates/projects.mjs';
import { sellerCheck, TOOL_PATH } from './templates/tools.mjs';
import { trackerCsv, trackerPage, trackersIndex } from './templates/trackers.mjs';
import { answerPage, answersIndex } from './templates/answers.mjs';
import { withContents } from './templates/contents.mjs';
import { newPage, newsList } from './templates/news.mjs';
import { ATTACK_FIELDS, attacksPage } from './templates/attacks.mjs';
import { WATCH_CSV, WATCH_FEED, WATCH_JSON, WATCH_TITLE, ownView, sinceReadLine, watchPage, watchView } from './templates/watch.mjs';
import { watchCsv, watchFeed, watchJson } from './templates/watch-files.mjs';
import { atomFeed, llmsTxt, robotsTxt, sitemap } from './templates/feeds.mjs';
import { aboutGraph, answerArticle, blogPosting, dataset, homeGraph } from './templates/structured-data.mjs';
import { esc, relativeUrl } from './templates/util.mjs';
import { readPngText, shareText } from './scripts/png-text.mjs';
import { collectWatchSources, trackerRows } from './scripts/watch.mjs';
import { isDay, loadDates, loadProposals, utcDay } from './scripts/watch-lists.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const CONTENT = join(ROOT, 'content');
const STATIC = join(ROOT, 'static');
const DIST = join(ROOT, 'dist');
// Build into a private folder and swap it in at the end, so dist/ is never half-written.
const OUT = join(ROOT, `.dist-tmp-${process.pid}`);
const HEADSHOT = join(STATIC, 'andrii-barabash.jpg');
const SHARE_IMAGE = join(STATIC, 'share.png');
// What scripts/watch.mjs last read, shown on /watch/. The build only reads it.
const WATCH_DATA = join(ROOT, 'data', 'watch.json');
// The two lists kept by hand for /watch/: the dates that are coming, and the open proposals.
const WATCH_DATES = join(ROOT, 'data', 'watch-dates.json');
const WATCH_PROPOSALS = join(ROOT, 'data', 'watch-proposals.json');
// The day /watch/ counts days from: the UTC day of the build. WATCH_TODAY=YYYY-MM-DD
// sets it, so `npm run check` can build twice, or as if on another day, and compare.
const WATCH_TODAY = process.env.WATCH_TODAY || utcDay();
const allowTodo = process.argv.includes('--allow-todo');
const BASE_PATH = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');

const MONEY_MOVED_FEED = { href: '/money-moved/feed.xml', title: 'Money, Moved' };
const TYPE_LABELS = { newsletter: 'Newsletter', 'build-note': 'Build note', post: 'Post', report: 'Report' };
// A report is first published on this site, so it has no LinkedIn original and carries its own sources.
const OWN_TYPES = new Set(['report']);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** Split a Markdown file into its YAML front matter and its body. */
async function readMarkdown(path) {
  const text = (await readFile(path, 'utf8')).replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: text };
  return { data: parseYaml(match[1]) ?? {}, body: match[2] };
}

/**
 * Markdown to HTML without changing a word:
 * - the highest heading level in a piece becomes h2 (the page title is the h1);
 * - headings with no text are left out;
 * - lines holding only spaces or non-breaking spaces count as blank lines,
 *   so they separate paragraphs as they did in the original post;
 * - with `breaks`, a single line break stays a line break (used for LinkedIn posts);
 * - tables name each cell's column in `data-label` and keep explicit ARIA roles, so on a
 *   narrow screen the CSS can stack every row and still say which column each value is from;
 * - notes (footnotes in Markdown's usual form: `[^id]` where a source backs the text,
 *   `[^id]: Label: https://...` on a line of its own) are numbered in the order they are
 *   defined and listed where their definitions stand. A note cited in a table row goes
 *   into the row's own "Sources" cell, once, next to the row it backs; a note cited in running
 *   text becomes a superscript number that links to its place in the list.
 */
function renderMarkdown(source, { breaks = false } = {}) {
  const { text, notes } = takeNotes(
    source
      .split('\n')
      .map((line) => (/^\s*$/.test(line) ? '' : line))
      .join('\n'),
  );
  const md = new Marked({ gfm: true, breaks });
  const depths = md
    .lexer(text)
    .filter((t) => t.type === 'heading' && t.text.trim())
    .map((t) => t.depth);
  const shift = depths.length ? 2 - Math.min(...depths) : 0;
  const note = (id) => {
    if (!notes.has(id)) throw new Error(`note [^${id}] is cited but never defined`);
    notes.get(id).cited = true;
    return notes.get(id);
  };
  md.use({
    extensions: [
      {
        name: 'noteRef',
        level: 'inline',
        start: (src) => src.indexOf('[^'),
        tokenizer(src) {
          const m = /^\[\^([^\]\s]+)\]/.exec(src);
          return m ? { type: 'noteRef', raw: m[0], id: m[1] } : undefined;
        },
        renderer: ({ id }) => `${NOTE_OPEN}${id}${NOTE_CLOSE}`,
      },
    ],
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens).trim();
        if (!inner) return '';
        const level = Math.min(6, depth + shift);
        return `<h${level}>${inner}</h${level}>\n`;
      },
      table({ header, rows }) {
        const labels = header.map((cell) => this.parser.parseInline(cell.tokens));
        const rendered = rows.map((row) => row.map((cell) => this.parser.parseInline(cell.tokens)));
        // A note cited in several cells of a row is listed once, where the row first cites it.
        const cited = rendered.map((cells) => [...new Set(cells.flatMap((html) => [...html.matchAll(NOTE_RE)].map((m) => note(m[1]))))]);
        const withSources = cited.some((list) => list.length);
        const head = labels.map((label) => `<th role="columnheader" scope="col">${label}</th>`).join('');
        const body = rendered.map((cells, r) => {
          const tds = cells.map((html, i) => {
            const inner = html.replace(NOTE_RE, '').trim();
            const label = esc(plainText(labels[i] ?? ''));
            // The first column names the row (the product), so it is the row's header.
            return i === 0
              ? `<th role="rowheader" scope="row" data-label="${label}">${inner}</th>`
              : `<td role="cell" data-label="${label}">${inner}</td>`;
          });
          if (withSources) {
            const items = cited[r].map((n) => `<li><span class="note-number">${n.number}</span> ${n.short}</li>`);
            tds.push(`<td role="cell" class="row-sources" data-label="Sources">${items.length ? `<ol>${items.join('')}</ol>` : ''}</td>`);
          }
          return `<tr role="row">${tds.join('')}</tr>`;
        });
        return `<table role="table">
<thead role="rowgroup"><tr role="row">${head}${withSources ? '<th role="columnheader" scope="col" class="row-sources">Sources</th>' : ''}</tr></thead>
<tbody role="rowgroup">
${body.join('\n')}
</tbody>
</table>
`;
      },
    },
  });

  for (const n of notes.values()) {
    const at = n.text.lastIndexOf(': http');
    n.full = md.parseInline(n.text);
    n.short = at === -1 ? md.parseInline(n.text) : `<a href="${esc(n.text.slice(at + 2))}">${md.parseInline(n.text.slice(0, at))}</a>`;
  }
  const html = md
    .parse(text)
    .replace(NOTE_RE, (m, id) => `<sup class="note-ref"><a href="#note-${note(id).number}">${note(id).number}</a></sup>`)
    .replace(
      NOTES_PLACE,
      () => `<ol class="notes">\n${[...notes.values()].map((n) => `<li id="note-${n.number}">${n.full}</li>`).join('\n')}\n</ol>\n`,
    );
  const unused = [...notes.keys()].filter((id) => !notes.get(id).cited);
  if (unused.length) throw new Error(`notes defined but never cited: ${unused.map((id) => `[^${id}]`).join(', ')}`);
  return html;
}

// Where a note is cited, between rendering and placing it (private-use characters never occur in the content).
const NOTE_OPEN = '';
const NOTE_CLOSE = '';
const NOTE_RE = /([^]+)/g;
const NOTES_PLACE = '<!-- notes -->\n';

/** Pull `[^id]: text` lines out of a Markdown text; the list goes where the first one stood. */
function takeNotes(markdown) {
  const notes = new Map();
  const lines = [];
  for (const line of markdown.split('\n')) {
    const m = line.match(/^\[\^([^\]\s]+)\]:\s+(.+)$/);
    if (!m) {
      lines.push(line);
      continue;
    }
    if (notes.has(m[1])) throw new Error(`note [^${m[1]}] is defined twice`);
    if (!notes.size) lines.push(NOTES_PLACE.trim());
    notes.set(m[1], { number: notes.size + 1, text: m[2], cited: false });
  }
  return { text: lines.join('\n'), notes };
}

/** The text of an HTML fragment, tags and entities removed. */
function plainText(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&[#\w]+;/g, ' ')
    .trim();
}

/**
 * Every link to another site opens in a new tab and says so to screen readers.
 * Applied to every page the build writes, so no template or piece can miss it;
 * `npm run check` fails if a page breaks the rule. Feeds and llms.txt are left
 * alone: readers there decide for themselves where a link opens.
 */
function newTabForOtherSites(html, ownHost) {
  const own = ownHost.replace(/^www\./, '');
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (whole, attrs, inner) => {
    const href = attrs.match(/\bhref="([^"]*)"/)?.[1] ?? '';
    if (!/^https?:\/\//i.test(href)) return whole;
    if (new URL(href.replace(/&amp;/g, '&')).host.replace(/^www\./, '') === own) return whole;
    const rel = attrs.match(/\brel="([^"]*)"/)?.[1];
    const withRel = rel
      ? attrs.replace(/\brel="[^"]*"/, `rel="${[...new Set([...rel.split(/\s+/), 'noopener'])].join(' ')}"`)
      : `${attrs} rel="noopener"`;
    const withTarget = /\btarget=/.test(withRel) ? withRel.replace(/\btarget="[^"]*"/, 'target="_blank"') : `${withRel} target="_blank"`;
    const note = inner.includes('(opens in a new tab)') ? '' : '<span class="vh"> (opens in a new tab)</span>';
    return `<a${withTarget}>${inner}${note}</a>`;
  });
}

/** "2026-11-02" -> "Nov 2, 2026" */
function dateText(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** One calendar month after a day, or the month's last day when it is shorter. Trackers are re-checked monthly. */
function monthAfter(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const year = m === 12 ? y + 1 : y;
  const month = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** Width and height of a baseline or progressive JPEG, read from its SOF marker. */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

/** Width and height of a PNG, from its IHDR chunk. */
function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

async function walk(dir) {
  const out = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort(byName)) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

async function writePage(path, html) {
  const file = join(OUT, path, path.endsWith('/') ? 'index.html' : '');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

/** Every piece in content/writing/<date>-<slug>/index.md, newest first. */
async function loadWriting() {
  const root = join(CONTENT, 'writing');
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).sort(byName);
  const pieces = [];
  for (const { name } of dirs) {
    const dir = join(root, name);
    const { data, body } = await readMarkdown(join(dir, 'index.md'));
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date);
    const slug = name.replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const where = `content/writing/${name}/index.md`;
    const required = OWN_TYPES.has(data.type) ? ['title', 'description', 'date', 'type'] : ['title', 'description', 'date', 'type', 'original'];
    for (const field of required) {
      if (!data[field]) throw new Error(`${where}: missing "${field}" in front matter`);
    }
    if (!name.startsWith(date)) throw new Error(`${where}: folder date and front matter date differ`);
    if (!TYPE_LABELS[data.type]) throw new Error(`${where}: unknown type "${data.type}"`);

    const coverFile = join(dir, 'cover.png');
    const cover = existsSync(coverFile) ? pngSize(await readFile(coverFile)) : null;
    const assets = (await readdir(dir)).filter((f) => f !== 'index.md').sort();

    pieces.push({
      ...data,
      date,
      slug,
      dir,
      assets,
      cover,
      coverAlt: data.issue ? `Cover of ${data.series}, issue ${data.issue}: ${data.title}` : `Cover image: ${data.title}`,
      path: `/writing/${slug}/`,
      dateText: dateText(date),
      typeLabel: TYPE_LABELS[data.type],
      corrected: [...body.matchAll(/^\*Correction, ([A-Z][a-z]+ \d{1,2}, \d{4}):/gm)].map((m) => isoFromText(m[1], where)),
      html: renderMarkdown(body, { breaks: data.type !== 'newsletter' && !OWN_TYPES.has(data.type) }),
    });
  }
  return pieces.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? -1 : 1));
}

/** Every project in content/projects/<slug>/index.md. Other files there are source notes, not pages. */
async function loadProjects() {
  const root = join(CONTENT, 'projects');
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).sort(byName);
  const projects = [];
  for (const { name } of dirs) {
    const { data, body } = await readMarkdown(join(root, name, 'index.md'));
    for (const field of ['title', 'description', 'summary', 'license']) {
      if (!data[field]) throw new Error(`content/projects/${name}/index.md: missing "${field}" in front matter`);
    }
    projects.push({ ...data, slug: name, path: `/projects/${name}/`, html: renderMarkdown(body) });
  }
  return projects;
}

/**
 * The <title> of a page made from front matter: "<title> | <site name>", or
 * `title_tag` when the page sets one, written by hand, so the title in search
 * results stays within 70 characters (check 18) while the h1 keeps the full title.
 */
const titleTag = (site, item) => item.title_tag ?? `${item.title} | ${site.name}`;

/** A front matter date (YAML reads 2026-12-11 as a Date) as YYYY-MM-DD. */
const isoDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : String(value));

/**
 * Every tracker in content/trackers/<slug>/index.md: a table kept up to date,
 * with the date of its last full check and a change log in the text. Its CSV is
 * made from the same Markdown tables, so the download always matches the page.
 */
async function loadTrackers() {
  const root = join(CONTENT, 'trackers');
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).sort(byName);
  const trackers = [];
  for (const { name } of dirs) {
    const where = `content/trackers/${name}/index.md`;
    const { data, body } = await readMarkdown(join(root, name, 'index.md'));
    for (const field of ['title', 'description', 'summary', 'first_published', 'last_checked']) {
      if (!data[field]) throw new Error(`${where}: missing "${field}" in front matter`);
    }
    if (data.read_more && !Array.isArray(data.read_more)) throw new Error(`${where}: "read_more" must be a list of site paths`);
    const first_published = isoDate(data.first_published);
    const last_checked = isoDate(data.last_checked);
    trackers.push({
      ...data,
      read_more: data.read_more ?? [],
      first_published,
      last_checked,
      slug: name,
      path: `/trackers/${name}/`,
      csvPath: `/trackers/${name}/${name}.csv`,
      checkedText: dateText(last_checked),
      next_check: monthAfter(last_checked),
      nextCheckText: dateText(monthAfter(last_checked)),
      publishedText: dateText(first_published),
      ...tableData(body, where),
      changes: changeLog(body, where),
      html: renderMarkdown(body),
    });
  }
  return trackers.sort((a, b) => (a.last_checked < b.last_checked ? 1 : a.last_checked > b.last_checked ? -1 : 0));
}

/** An answer starts with the answer itself: its first paragraph, this many words long. */
const ANSWER_WORDS = [40, 60];

/**
 * Every answer page in content/answers/<slug>/index.md. The title is the question;
 * the first paragraph is the answer, 40 to 60 words, so it can be quoted on its own;
 * `read_more` lists the site paths of the longer pieces and trackers behind it.
 */
async function loadAnswers() {
  const root = join(CONTENT, 'answers');
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).sort(byName);
  const answers = [];
  for (const { name } of dirs) {
    const where = `content/answers/${name}/index.md`;
    const { data, body } = await readMarkdown(join(root, name, 'index.md'));
    for (const field of ['title', 'description', 'published', 'last_checked', 'read_more']) {
      if (!data[field]) throw new Error(`${where}: missing "${field}" in front matter`);
    }
    const first = new Marked().lexer(body).find((t) => t.type === 'paragraph');
    const answer = first ? textOf(new Marked().parseInline(first.text)).replace(/\s+/g, ' ').trim() : '';
    const words = answer.split(' ').filter(Boolean).length;
    if (words < ANSWER_WORDS[0] || words > ANSWER_WORDS[1]) {
      throw new Error(`${where}: the answer (first paragraph) has ${words} words; it needs ${ANSWER_WORDS[0]} to ${ANSWER_WORDS[1]}`);
    }
    const last_checked = isoDate(data.last_checked);
    answers.push({
      ...data,
      published: isoDate(data.published),
      last_checked,
      slug: name,
      path: `/answers/${name}/`,
      checkedText: dateText(last_checked),
      answer,
      html: renderMarkdown(body),
    });
  }
  return answers;
}

/** The answers in the groups that content/site.md lists under `answer_topics`; each answer is in exactly one. */
function answersByTopic(topics, answers) {
  const listed = topics.flatMap((t) => t.answers);
  for (const slug of listed) {
    if (!answers.some((a) => a.slug === slug)) throw new Error(`content/site.md: answer_topics has "${slug}", which is not in content/answers/`);
    if (listed.indexOf(slug) !== listed.lastIndexOf(slug)) throw new Error(`content/site.md: answer_topics lists "${slug}" twice`);
  }
  const missing = answers.find((a) => !listed.includes(a.slug));
  if (missing) throw new Error(`content/site.md: add "${missing.slug}" to a topic under answer_topics`);
  return topics.map((t) => ({ ...t, answers: t.answers.map((slug) => answers.find((a) => a.slug === slug)) }));
}

/**
 * The attack catalog in content/attacks/index.md: front matter lists the attacks,
 * newest first; the body is the introduction. Each attack's `id` is its anchor
 * on /attacks/, so it must stay the same once published. `source` is a piece on
 * this site (by path) or the full URL of the published note plus `source_title`.
 */
async function loadAttacks(pieces) {
  const where = 'content/attacks/index.md';
  const { data, body } = await readMarkdown(join(CONTENT, 'attacks', 'index.md'));
  for (const field of ['title', 'description', 'updated', 'attacks']) {
    if (!data[field]) throw new Error(`${where}: missing "${field}" in front matter`);
  }
  const inline = (text) => new Marked().parseInline(String(text).trim());
  const ids = new Set();
  const attacks = data.attacks.map((a, i) => {
    const at = `${where}: attack ${i + 1}${a.id ? ` (${a.id})` : ''}`;
    for (const field of ['id', 'title', 'published', 'source', 'asked_by', 'question', 'test', 'summary']) {
      if (!a[field]) throw new Error(`${at}: missing "${field}"`);
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) throw new Error(`${at}: the id must be lowercase words joined by hyphens`);
    if (ids.has(a.id)) throw new Error(`${at}: the id is used twice`);
    ids.add(a.id);
    if (!a.after && !a.result) throw new Error(`${at}: needs "after" (what the fix changed) or "result" (when nothing was fixed)`);
    if (a.before && !a.after) throw new Error(`${at}: "before" needs an "after"`);
    let sourceTitle = a.source_title;
    if (a.source.startsWith('/')) {
      const piece = pieces.find((p) => p.path === a.source);
      if (!piece) throw new Error(`${at}: source ${a.source} is not a piece on this site`);
      sourceTitle ??= piece.title;
    } else if (!/^https:\/\//.test(a.source) || !sourceTitle) {
      throw new Error(`${at}: an outside source needs a full https URL and "source_title"`);
    }
    const published = isoDate(a.published);
    const html = Object.fromEntries(ATTACK_FIELDS.map(([key]) => [key, a[key] ? inline(a[key]) : '']));
    return { ...a, published, publishedText: dateText(published), sourceTitle, html };
  });
  attacks.forEach((a, i) => {
    if (i && a.published > attacks[i - 1].published) throw new Error(`${where}: list the attacks newest first (${a.id})`);
  });
  const updated = isoDate(data.updated);
  return { ...data, updated, updatedText: dateText(updated), path: '/attacks/', attacks, html: renderMarkdown(body) };
}

/** "December 26, 2026" as YYYY-MM-DD. */
function isoFromText(text, where) {
  const m = text.match(/^([A-Z][a-z]{2})[a-z]* (\d{1,2}), (\d{4})$/);
  const month = m ? MONTHS.indexOf(m[1]) + 1 : 0;
  if (!month) throw new Error(`${where}: "${text}" isn't a date like "December 26, 2026"`);
  return `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

/**
 * A tracker's "## What changed" list as data, newest first: { date, first, note }.
 * `note` is the opening sentence under each date, as plain text. The oldest entry is
 * `first`, the day the tracker was new. Left out: days that only say "No change to
 * the table", and the day a tracker's report came out, which the report itself covers.
 */
function changeLog(body, where) {
  const md = new Marked({ gfm: true });
  const plain = (markdown) => textOf(md.parseInline(markdown.replace(/\[\^[^\]\s]+\]/g, ''))).replace(/\s+/g, ' ').trim();
  const tokens = md.lexer(body);
  const start = tokens.findIndex((t) => t.type === 'heading' && t.depth === 2 && t.text.trim() === 'What changed');
  if (start === -1) throw new Error(`${where}: no "## What changed" list`);
  const days = [];
  for (const token of tokens.slice(start + 1)) {
    if (token.type === 'heading' && token.depth <= 2) break;
    if (token.type === 'heading') days.push({ date: isoFromText(plain(token.text), where), lines: [] });
    else if (days.length && token.type === 'list') days.at(-1).lines.push(...token.items.map((item) => plain(item.text)));
    else if (days.length && token.type === 'paragraph') days.at(-1).lines.push(plain(token.text));
  }
  if (!days.length) throw new Error(`${where}: "## What changed" has no dated entry`);
  days.forEach((day, i) => {
    if (!day.lines.length) throw new Error(`${where}: "What changed" says nothing under ${day.date}`);
    if (i && day.date >= days[i - 1].date) throw new Error(`${where}: list "What changed" newest first (${day.date})`);
  });
  const changes = days
    .filter((day) => !day.lines.every((line) => line.startsWith('No change to the table')))
    .filter((day) => !day.lines[0].startsWith('First published as a report'))
    // The first sentence ends at a full stop, but not at the one in "U.S. Bank".
    .map((day) => ({ date: day.date, first: false, note: day.lines[0].match(/^.*?(?<!\b[A-Z])[.!?](?=\s|$)/)?.[0] ?? day.lines[0] }));
  if (!changes.length) throw new Error(`${where}: "What changed" never says when the tracker was first published`);
  changes[changes.length - 1] = { ...changes.at(-1), first: true, note: '' };
  return changes;
}

/**
 * What's new on the site, newest first: every piece, tracker and answer on the day it
 * came out, every change to a tracker and every dated correction to a piece. `lead`
 * marks what the home page shows: new writing and new trackers.
 */
function newsOf({ pieces, trackers, answers }) {
  const item = ({ title, path }, date, kind, rest) => ({ title, path, date, dateText: dateText(date), kind, lead: false, ...rest });
  return [
    ...trackers.flatMap((t) => t.changes.filter((c) => c.first).map((c) => item(t, c.date, 'New tracker', { lead: true }))),
    ...pieces.map((p) => item(p, p.date, p.typeLabel, { lead: true })),
    ...trackers.flatMap((t) => t.changes.filter((c) => !c.first).map((c) => item(t, c.date, 'Tracker updated', { note: c.note }))),
    ...pieces.flatMap((p) => p.corrected.map((date) => item(p, date, `${p.typeLabel} corrected`))),
    ...answers.map((a) => item(a, a.published, 'New answer')),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** The day a note says its source was read ("read Dec 26, 2026"), as YYYY-MM-DD, or ''. */
function readDate(note) {
  const m = note.match(/\bread ([A-Z][a-z]{2})[a-z]* (\d{1,2}), (\d{4})/);
  const month = m ? MONTHS.indexOf(m[1]) + 1 : 0;
  return month ? `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}` : '';
}

/**
 * A tracker's tables as data, for its CSV and its Dataset structured data. Each row
 * has its group (the heading above its table), the product (the bold words in the
 * first cell), its scope (the words in brackets after them), the other cells as
 * plain text, the links of the sources cited in the row and the day they were read
 * (from "read December 26, 2026" in the notes, the latest one; empty when none says).
 */
function tableData(body, where) {
  const sources = new Map();
  const readOn = new Map();
  const lines = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^\[\^([^\]\s]+)\]:\s+(.+)$/);
    if (!m) lines.push(line);
    else if (m[2].includes(': http')) {
      sources.set(m[1], m[2].slice(m[2].lastIndexOf(': http') + 2));
      readOn.set(m[1], readDate(m[2]));
    }
  }
  const md = new Marked({ gfm: true });
  const plain = (markdown) => textOf(md.parseInline(markdown.replace(/\[\^[^\]\s]+\]/g, ''))).replace(/\s+/g, ' ').trim();
  let group = '';
  let columns = null;
  const rows = [];
  for (const token of md.lexer(lines.join('\n'))) {
    if (token.type === 'heading') group = plain(token.text);
    if (token.type !== 'table') continue;
    const header = token.header.map((cell) => plain(cell.text));
    if (columns && header.join('|') !== columns.join('|')) throw new Error(`${where}: every table needs the same columns`);
    columns = header;
    for (const cells of token.rows.map((row) => row.map((cell) => cell.text))) {
      const first = cells[0].match(/^\*\*(.+?)\*\*(.*)$/s);
      const ids = cells.flatMap((cell) => [...cell.matchAll(/\[\^([^\]\s]+)\]/g)].map((m) => m[1]));
      for (const id of ids) if (!sources.has(id)) throw new Error(`${where}: [^${id}] has no link`);
      rows.push({
        group,
        product: plain(first ? first[1] : cells[0]),
        scope: first ? plain(first[2]).replace(/^\((.*)\)$/s, '$1') : '',
        cells: cells.slice(1).map(plain),
        sources: [...new Set(ids.map((id) => sources.get(id)))],
        read: ids.map((id) => readOn.get(id)).sort().at(-1) ?? '',
      });
    }
  }
  if (!rows.length) throw new Error(`${where}: no table`);
  return { columns, rows, sourceUrls: [...new Set(sources.values())] };
}

/** The text of an HTML fragment, tags removed and entities decoded (for the CSV). */
function textOf(html) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
      e[0] !== '#' ? (named[e] ?? m) : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))),
    );
}

/** data/watch.json, or null when there is none yet. A file that isn't JSON stops the build, so a broken file never ships. */
async function loadWatchData() {
  if (!existsSync(WATCH_DATA)) return null;
  try {
    return JSON.parse(await readFile(WATCH_DATA, 'utf8'));
  } catch (error) {
    throw new Error(`data/watch.json: ${error.message}`);
  }
}

/** Problems that stop the build: images without alt text, and unfinished content. */
async function audit() {
  const errors = [];
  const todos = [];
  for (const file of await walk(OUT)) {
    if (!/\.(html|xml|txt|vcf|csv)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    const name = relative(OUT, file);
    for (const img of text.match(/<img\b[^>]*>/g) ?? []) {
      if (!/\balt="[^"]+"/.test(img)) errors.push(`${name}: image without alt text: ${img}`);
    }
    text.split('\n').forEach((line, n) => {
      if (line.includes('TODO(Andrii)')) todos.push(`${name}:${n + 1}: ${line.trim()}`);
    });
  }
  return { errors, todos };
}

/** The About page's press bio in two lengths, in words: [fewest, most]. */
const PRESS_BIO_WORDS = { press_bio_short: [45, 55], press_bio: [90, 110] };
const wordCount = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean).length;

/** The press bios and topics in content/site.md: lengths in range, three topics, each linking to a page here. */
function checkPressKit(site) {
  for (const [key, [min, max]] of Object.entries(PRESS_BIO_WORDS)) {
    const words = wordCount(site[key]);
    if (words < min || words > max) throw new Error(`content/site.md: ${key} has ${words} words; it needs ${min} to ${max}`);
  }
  if (!Array.isArray(site.press_topics) || site.press_topics.length !== 3) throw new Error('content/site.md: press_topics needs three topics');
  for (const [i, t] of site.press_topics.entries()) {
    for (const field of ['title', 'text', 'href']) {
      if (!t[field]) throw new Error(`content/site.md: press_topics ${i + 1} has no ${field}`);
    }
    if (!t.href.startsWith('/')) throw new Error(`content/site.md: press_topics ${i + 1} must link to a page on this site`);
  }
}

async function build() {
  const { data: site, body: bio } = await readMarkdown(join(CONTENT, 'site.md'));
  checkPressKit(site);
  const { data: career } = await readMarkdown(join(CONTENT, 'career.md'));
  const pieces = await loadWriting();
  const issues = pieces.filter((p) => p.type === 'newsletter').sort((a, b) => a.issue - b.issue);
  const projects = await loadProjects();
  const trackers = await loadTrackers();
  const answers = await loadAnswers();
  const topics = answersByTopic(site.answer_topics, answers);
  const catalog = await loadAttacks(pieces);
  const reportOf = (tracker) => {
    const piece = pieces.find((p) => p.slug === tracker.report);
    if (!piece) throw new Error(`content/trackers/${tracker.slug}/index.md: report "${tracker.report}" is not a piece in content/writing/`);
    return piece;
  };
  const ownHost = new URL(site.url).host;

  await rm(OUT, { recursive: true, force: true });
  await cp(STATIC, OUT, { recursive: true });

  const headshot = existsSync(HEADSHOT) ? jpegSize(await readFile(HEADSHOT)) : null;
  const notes = [];
  if (!headshot) notes.push('No headshot yet: add static/andrii-barabash.jpg (the About page shows it once it exists).');

  // Every page shares the default image unless it has its own (a piece's cover.png).
  if (!existsSync(SHARE_IMAGE)) throw new Error('static/share.png is missing: run `npm run share-image`.');
  const shareImage = { path: '/share.png', ...pngSize(await readFile(SHARE_IMAGE)), alt: site.share_image_alt };
  const imageFor = (piece) =>
    piece.cover ? { path: `${piece.path}cover.png`, width: piece.cover.width, height: piece.cover.height, alt: piece.coverAlt } : shareImage;

  // Each tracker and answer has a share image of its own, next to its index.md,
  // made by `npm run share-image`. It stores the text it shows, so an image
  // that still shows an old title stops the build.
  const pageImage = async (section, item, kind) => {
    const file = join(CONTENT, section, item.slug, 'share.png');
    const text = shareText(kind, item.title);
    const buf = existsSync(file) ? await readFile(file) : null;
    if (!buf || readPngText(buf, 'Title') !== text) {
      throw new Error(`content/${section}/${item.slug}/share.png is ${buf ? 'out of date' : 'missing'}: run \`npm run share-image\`.`);
    }
    return { path: `${item.path}share.png`, file, ...pngSize(buf), alt: text };
  };
  for (const tracker of trackers) tracker.image = await pageImage('trackers', tracker, 'Tracker');
  for (const answer of answers) answer.image = await pageImage('answers', answer, 'Answer');

  // What a tracker's or an answer's "Read more" links to: a piece or a tracker, by its path.
  const titleOf = (path, where) => {
    const target = [...pieces, ...trackers].find((t) => t.path === path);
    if (!target) throw new Error(`${where}: read_more has ${path}, which is not a piece or a tracker`);
    return { title: target.title, path };
  };

  // Every archived piece links to the pages that keep its subject up to date:
  // the trackers and answers that list it under read_more, and the attack
  // catalog when one of its attacks comes from the piece. A report's own
  // tracker is named in its header instead.
  const keptUpToDate = (piece) => [
    ...trackers
      .filter((t) => t.read_more.includes(piece.path))
      .map((t) => ({ kind: 'Tracker', title: t.title, path: t.path, when: 'last checked', date: t.last_checked, dateText: t.checkedText })),
    ...answers
      .filter((a) => a.read_more.includes(piece.path))
      .map((a) => ({ kind: 'Answer', title: a.title, path: a.path, when: 'last checked', date: a.last_checked, dateText: a.checkedText })),
    ...(catalog.attacks.some((a) => a.source === piece.path)
      ? [{ kind: 'Attack catalog', title: catalog.title, path: catalog.path, when: 'updated', date: catalog.updated, dateText: catalog.updatedText }]
      : []),
  ];
  const trackerOf = (piece) => trackers.find((t) => t.report && reportOf(t) === piece);
  for (const piece of pieces) {
    if (!trackerOf(piece) && keptUpToDate(piece).length === 0) {
      throw new Error(
        `${relative(ROOT, piece.dir)}/index.md: no tracker, answer or attack links to this piece. Add its path to the read_more of the tracker or answer it supports.`,
      );
    }
  }

  const news = newsOf({ pieces, trackers, answers });
  // /watch/: the files and drafts the trackers cite today, with what the data file last read of each.
  // Until there is a first reading, the page says so, stays out of search engines and nothing links to it.
  // The two hand-kept lists are checked first: an item without a source or with a malformed date stops the build.
  if (!isDay(WATCH_TODAY)) throw new Error(`WATCH_TODAY=${WATCH_TODAY} isn't a date (YYYY-MM-DD)`);
  const watchDates = loadDates(WATCH_DATES);
  const watchProposals = loadProposals(WATCH_PROPOSALS);
  const watchRows = trackerRows(join(CONTENT, 'trackers'));
  const watch = watchView(collectWatchSources(join(CONTENT, 'trackers')), await loadWatchData(), trackers, {
    today: WATCH_TODAY,
    dates: watchDates.items,
    proposals: watchProposals.items,
    rows: watchRows,
  });
  // The state of his own trackers and published tests, from the site's own pages.
  watch.own = ownView(watch, trackers, watchRows, catalog);
  const watchProblems = [...watchDates.problems, ...watchProposals.problems, ...watch.problems];
  if (watchProblems.length) throw new Error(`The watch page's hand-kept lists:\n  ${watchProblems.join('\n  ')}`);
  site.watch_live = Boolean(watch.generated);
  // What a project marked `tests: true` shows of its own testing: the attack catalog and the build notes.
  const tests = { catalog, notes: pieces.filter((p) => p.type === 'build-note') };
  // The home page lists the trackers by their last change, newest first.
  const changed = trackers
    .map((t) => ({ ...t, changed: t.changes[0].date, changedText: dateText(t.changes[0].date) }))
    .sort((a, b) => (a.changed < b.changed ? 1 : a.changed > b.changed ? -1 : 0));

  const pages = [
    {
      path: '/',
      meta: site.pages.home,
      lastmod: news[0].date,
      jsonLd: homeGraph(site, { headshot }),
      render: (p) => home(site, p, { latest: newsList(p, news.filter((n) => n.lead).slice(0, 5)), trackers: changed, watch }),
    },
    { path: '/new/', meta: site.pages.new, lastmod: news[0].date, render: (p) => newPage(site, p, { news }) },
    {
      path: '/trackers/',
      meta: site.pages.trackers,
      lastmod: trackers[0].last_checked,
      render: (p) => trackersIndex(site, p, { trackers }),
    },
    {
      path: '/watch/',
      meta: site.pages.watch,
      noindex: !watch.generated,
      lastmod: watch.generated?.slice(0, 10),
      wide: true,
      feeds: watch.generated ? [{ href: WATCH_FEED, title: WATCH_TITLE }] : [],
      render: (p) => watchPage(site, p, { view: watch }),
    },
    // A tracker reads like a report: its tables use the width beside the text column.
    ...trackers.map((tracker) => ({
      path: tracker.path,
      meta: { title: titleTag(site, tracker), description: tracker.description },
      jsonLd: dataset(site, tracker),
      image: tracker.image,
      wide: true,
      contents: true,
      lastmod: tracker.last_checked,
      render: (p) =>
        trackerPage(site, p, {
          tracker,
          report: tracker.report ? reportOf(tracker) : null,
          readMore: tracker.read_more.map((path) => titleOf(path, `content/trackers/${tracker.slug}/index.md`)),
          // Which of this page's sources changed after it read them (the watch page's data), once there is data.
          sinceRead: sinceReadLine(watch, tracker.slug, p.url),
        }),
    })),
    {
      path: '/attacks/',
      meta: { title: titleTag(site, catalog), description: catalog.description },
      contents: true,
      lastmod: catalog.updated,
      render: (p) => attacksPage(site, p, { catalog }),
    },
    {
      path: '/answers/',
      meta: site.pages.answers,
      lastmod: answers.reduce((max, a) => (a.last_checked > max ? a.last_checked : max), answers[0].last_checked),
      render: (p) => answersIndex(site, p, { topics }),
    },
    ...answers.map((answer) => ({
      path: answer.path,
      meta: { title: titleTag(site, answer), description: answer.description },
      ogType: 'article',
      published: answer.published,
      image: answer.image,
      jsonLd: answerArticle(site, answer, answer.image),
      lastmod: answer.last_checked,
      render: (p) =>
        answerPage(site, p, { answer, readMore: answer.read_more.map((path) => titleOf(path, `content/answers/${answer.slug}/index.md`)) }),
    })),
    {
      path: '/about/',
      meta: site.pages.about,
      ogType: 'profile',
      jsonLd: aboutGraph(site, { headshot }),
      render: (p) =>
        about(site, p, {
          bioHtml: renderMarkdown(bio),
          career,
          headshot,
          pressBios: [
            { label: 'Short', words: wordCount(site.press_bio_short), text: site.press_bio_short },
            { label: 'Long', words: wordCount(site.press_bio), text: site.press_bio },
          ],
        }),
    },
    { path: '/contact/', meta: site.pages.contact, render: (p) => contact(site, p) },
    { path: '/writing/', meta: site.pages.writing, lastmod: pieces[0].date, render: (p) => writingIndex(site, p, { pieces, trackerOf }) },
    {
      path: '/money-moved/',
      meta: site.pages.money_moved,
      feeds: [MONEY_MOVED_FEED],
      lastmod: issues.at(-1).date,
      render: (p) => moneyMoved(site, p, { issues }),
    },
    { path: '/projects/', meta: site.pages.projects, render: (p) => projectsIndex(site, p, { projects, tests, tool: { path: TOOL_PATH } }) },
    // The one page with a form. On Cloudflare a function answers at this address and fills in
    // the result (functions/tools/check-a-seller/index.js); the file written here is its shell.
    {
      path: TOOL_PATH,
      meta: site.pages.check_a_seller,
      form: true,
      render: (p) =>
        sellerCheck(site, p, {
          identityTracker: trackers.find((t) => t.slug === 'agent-payment-identity'),
          project: projects[0],
          windowNote: pieces.find((piece) => piece.path.includes('a-seller-asked-for-30-days')),
        }),
    },
    ...projects.map((project) => ({
      path: project.path,
      meta: { title: titleTag(site, project), description: project.description },
      contents: true,
      render: (p) => projectPage(site, p, { project, tests: project.tests ? tests : null }),
    })),
    ...pieces.map((piece) => {
      const i = issues.indexOf(piece);
      return {
        path: piece.path,
        meta: { title: titleTag(site, piece), description: piece.description },
        ogType: 'article',
        published: piece.date,
        image: imageFor(piece),
        jsonLd: blogPosting(site, piece, imageFor(piece)),
        piece,
        // A report's tables and side column use the width beside the text column.
        wide: piece.type === 'report',
        contents: piece.type === 'report',
        lastmod: piece.date,
        feeds: piece.type === 'newsletter' ? [MONEY_MOVED_FEED] : [],
        render: (p) =>
          piecePage(site, p, { piece, prev: issues[i - 1], next: issues[i + 1], tracker: trackerOf(piece), kept: keptUpToDate(piece) }),
      };
    }),
  ];

  // `contents` marks the long pages, which open with links to their own sections.
  for (const { path, meta, render, contents, ...rest } of pages) {
    const page = {
      path,
      title: meta.title,
      description: meta.description,
      url: (to) => relativeUrl(path, to),
      ...rest,
      image: rest.image ?? shareImage,
    };
    const main = contents ? withContents(render(page), path) : render(page);
    await writePage(path, newTabForOtherSites(layout(site, page, main), ownHost));
  }

  // Each tracker's table as CSV, next to its page.
  for (const tracker of trackers) await writeFile(join(OUT, tracker.csvPath), trackerCsv(tracker));

  // Each tracker's and answer's share image, next to its page.
  for (const { image } of [...trackers, ...answers]) await copyFile(image.file, join(OUT, image.path));

  // Images and other files that sit next to a piece are published next to its page.
  for (const piece of pieces) {
    for (const asset of piece.assets) {
      await copyFile(join(piece.dir, asset), join(OUT, piece.path, asset));
    }
  }

  // The 404 page is served at any depth, so its links are root-relative
  // (under BASE_PATH when the host serves the site from a subfolder).
  const missing = {
    path: '/404.html',
    noindex: true,
    title: site.pages.notfound.title,
    description: site.pages.notfound.description,
    url: (to) => BASE_PATH + to,
    image: shareImage,
  };
  await writeFile(join(OUT, '404.html'), newTabForOtherSites(layout(site, missing, notFound(site, missing)), ownHost));

  await writeFile(join(OUT, 'andrii-barabash.vcf'), vcard(site));

  // Feeds carry the full text. The sitemap lists every page except the 404.
  await writeFile(
    join(OUT, 'feed.xml'),
    atomFeed(site, { path: '/feed.xml', title: site.name, subtitle: site.pages.writing.description, alternate: '/writing/', pieces }),
  );
  await writeFile(
    join(OUT, 'money-moved', 'feed.xml'),
    atomFeed(site, {
      path: '/money-moved/feed.xml',
      title: `Money, Moved | ${site.name}`,
      subtitle: site.pages.money_moved.description,
      alternate: '/money-moved/',
      pieces: [...issues].reverse(),
    }),
  );
  // The watch page's feed and its data, once it has data: the same view the page is made from.
  if (watch.generated) {
    await writeFile(join(OUT, WATCH_FEED), watchFeed(site, watch));
    await writeFile(join(OUT, WATCH_JSON), watchJson(site, watch));
    await writeFile(join(OUT, WATCH_CSV), watchCsv(site, watch));
  }
  await writeFile(join(OUT, 'sitemap.xml'), sitemap(site, pages.filter((p) => !p.noindex)));
  await writeFile(join(OUT, 'robots.txt'), robotsTxt(site));
  await writeFile(join(OUT, 'llms.txt'), llmsTxt(site, { pieces, projects, trackers, catalog, answers, watch }));

  const { errors, todos } = await audit();
  const files = (await walk(OUT)).length;
  for (const note of notes) console.log(`note: ${note}`);
  const fail = errors.length > 0 || (todos.length > 0 && !allowTodo);
  if (errors.length) console.error(`Build failed:\n  ${errors.join('\n  ')}`);
  if (todos.length) console.error(`${todos.length} TODO(Andrii) left in the output:\n  ${todos.join('\n  ')}`);
  if (fail) {
    await rm(OUT, { recursive: true, force: true });
    process.exit(1);
  }
  await rm(DIST, { recursive: true, force: true });
  await rename(OUT, DIST);
  console.log(`Built ${files} files into dist/.`);
}

try {
  await build();
} catch (error) {
  await rm(OUT, { recursive: true, force: true });
  throw error;
}
