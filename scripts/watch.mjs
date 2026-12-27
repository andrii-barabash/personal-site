// The collector behind /watch/ ("Agent payments: what changed"), run by
// .github/workflows/watch.yml. See "Watch page" in the README.
//
// Reads the source notes in content/trackers/*/index.md and, for the two kinds
// of source that carry a structured signal, asks for the current state:
//
//   - a file in a public GitHub repository (a note whose link is a github.com
//     blob URL): the last commit that touched the file, and the file's own
//     version line when it has one;
//   - an IETF draft (a datatracker.ietf.org or ietf.org link): the current
//     revision, its date and, when the reply carries one, the day it expires.
//
// Every other source is counted and left alone. It also reads the state of each
// pull request and issue in the hand-kept list data/watch-proposals.json: open,
// merged or closed, its title and the day of its last activity. The result is
// data/watch.json, which the build renders. Nothing here writes anywhere else.
//
//   node scripts/watch.mjs [--dry-run] [--trackers <folder>] [--proposals <file>] [--out <file>] [--previous <file>]
//
// --dry-run prints the data file and the summary instead of writing them.
// --trackers reads another folder of trackers and --proposals another list of
// proposals (for testing). --previous names the data file of the last run (the
// default is the file being written).
//
// It fails closed: a source that can't be read keeps the entry of its last
// good read, marked `ok: false`. A value is never guessed. What a source
// returns (a commit title, a version line, a pull request's title) is data: it
// is stored as written, shown as a quotation and never acted on.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { collectSources } from './source-watch.mjs';
import { PROPOSALS_FILE, isDay, loadProposals } from './watch-lists.mjs';

const TRACKERS = 'content/trackers';
const DATA_FILE = 'data/watch.json';
const TIMEOUT_MS = 25_000;
export const TITLE_MAX = 100; // characters of a commit title that are kept
const VERSION_LINES = 30; // a file's version line is looked for in its first lines only
const VERSION_MAX = 80;

// ---------------------------------------------------------------- what the trackers cite

/**
 * What kind of source a link is: a file in a GitHub repository, an IETF draft,
 * or neither (null). A link to a repository's front page, a pull request or an
 * RFC is neither: none of them names one file or one draft.
 */
export function classify(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  if (u.hostname === 'github.com') {
    const m = u.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/blob\/([^/]+)\/(.+)$/);
    if (!m) return null;
    let path;
    try {
      path = decodeURIComponent(m[4]);
    } catch {
      return null;
    }
    if (path.endsWith('/') || path.split('/').some((part) => part === '' || part === '.' || part === '..')) return null;
    const [, owner, repo, ref] = m;
    return { kind: 'github', key: `github:${owner}/${repo}@${ref}:${path}`, owner, repo, ref, path };
  }
  if (['datatracker.ietf.org', 'www.ietf.org', 'ietf.org'].includes(u.hostname)) {
    const m = u.pathname.match(/\/(draft-[a-z0-9]+(?:-[a-z0-9]+)*?)(?:-(\d{2}))?(?:\.(?:txt|html|xml|pdf))?\/?$/);
    if (!m) return null;
    return { kind: 'ietf', key: `ietf:${m[1]}`, name: m[1], citedRevision: m[2] ?? null };
  }
  return null;
}

/**
 * A paper on arXiv, from a link to its abstract or its PDF: the paper's number
 * and, when the link names one, the version it points to. Old-style numbers
 * (before 2007) are left alone: nothing on the site cites one.
 */
export function classifyPaper(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || !['arxiv.org', 'www.arxiv.org'].includes(u.hostname)) return null;
  const m = u.pathname.match(/^\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})(?:v([1-9]\d?))?(?:\.pdf)?\/?$/);
  if (!m) return null;
  return { kind: 'arxiv', key: `arxiv:${m[1]}`, id: m[1], citedVersion: m[2] ? Number(m[2]) : null };
}

/** Where a paper and one of its versions can be opened. */
export const paperLinks = (paper) => ({
  document: `https://arxiv.org/abs/${paper.id}`,
  change: paper.version ? `https://arxiv.org/abs/${paper.id}v${paper.version}` : null,
});

/** Where a source and its last change can be opened. Built from the parts, never taken from a reply. */
export function linksOf(source) {
  const segments = (path) => path.split('/').map(encodeURIComponent).join('/');
  if (source.kind === 'github') {
    const repo = `https://github.com/${source.owner}/${source.repo}`;
    return {
      document: `${repo}/blob/${encodeURIComponent(source.ref)}/${segments(source.path)}`,
      change: source.commit ? `${repo}/commit/${source.commit}` : null,
    };
  }
  return {
    document: `https://datatracker.ietf.org/doc/${source.name}/`,
    change: source.revision ? `https://datatracker.ietf.org/doc/html/${source.name}-${source.revision}` : null,
  };
}

/**
 * A note's text without the day it was read, the section it points to and
 * Markdown's code marks:
 * "AP2 documentation, flows, section 2, read Dec 13, 2026" -> "AP2 documentation, flows".
 * Nothing else is changed: the label stays the tracker's own words.
 */
export function labelOf(note) {
  return note
    .replace(/,?\s+(?:local copy\s+)?read(?: live)?(?: and)?(?: in full)?(?: on)? [A-Z][a-z]{2,8}\.? \d{1,2}, \d{4}.*$/s, '')
    .replace(/, (?:(?:header|opening lines?|opening paragraph) and )?sections? .*$/s, '')
    .replace(/, opening (?:lines?|paragraph)$/, '')
    .replace(/`/g, '')
    .replace(/[\s,;:.]+$/, '')
    .trim();
}

const MONTH_NUMBER = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/**
 * The day a tracker's note says its source was read, as YYYY-MM-DD: "read Dec 25, 2026",
 * "read live Dec 26, 2026", "read in full December 18, 2026". Null when the note gives none.
 */
export function readDay(note) {
  const m = String(note).match(/\bread\b[^.:;]*?\b([A-Z][a-z]{2,8})\.? (\d{1,2}), (\d{4})\b/);
  const month = m && MONTH_NUMBER[m[1].slice(0, 3).toLowerCase()];
  if (!month) return null;
  const iso = `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

/**
 * For each link a tracker cites, the day the tracker read it: Map of url -> { read, from }.
 * `from` is "note" when the link's own note gives the day, and "last_checked" when it doesn't and
 * the page's last-checked date stands in. Several notes for one link: the earliest day, so a cell
 * that rests on the older reading is not passed over.
 */
export function readDays(markdown) {
  const checked = markdown.match(/^last_checked:\s*["']?(\d{4}-\d{2}-\d{2})/m)?.[1] ?? null;
  const days = new Map();
  for (const line of markdown.split('\n')) {
    const m = line.match(/^\[\^[^\]]+\]:\s*(.*?):?\s*(https?:\/\/\S+)\s*$/);
    if (!m) continue;
    const own = readDay(m[1]);
    const next = own ? { read: own, from: 'note' } : checked ? { read: checked, from: 'last_checked' } : null;
    if (!next) continue;
    const had = days.get(m[2]);
    if (!had || next.read < had.read) days.set(m[2], next);
  }
  return days;
}

/** The rows of a tracker's tables that cite each link: Map of url -> row names, in the order of the page. */
export function citedRows(markdown) {
  const urlOf = new Map();
  for (const line of markdown.split('\n')) {
    const m = line.match(/^\[\^([^\]\s]+)\]:\s*.*?\s(https?:\/\/\S+)\s*$/);
    if (m) urlOf.set(m[1], m[2]);
  }
  const rows = new Map();
  for (const line of markdown.split('\n')) {
    if (!line.startsWith('|')) continue;
    const name = line.match(/^\|\s*\*\*(.+?)\*\*/)?.[1].replace(/\.$/, '').trim();
    if (!name) continue;
    for (const [, id] of line.matchAll(/\[\^([^\]\s]+)\]/g)) {
      const url = urlOf.get(id);
      if (!url) continue;
      const list = rows.get(url) ?? [];
      if (!list.includes(name)) list.push(name);
      rows.set(url, list);
    }
  }
  return rows;
}

/** The names of a tracker's rows, in the order of the page: the bold text that opens each row's first cell. */
export function rowNames(markdown) {
  const names = [];
  for (const line of markdown.split('\n')) {
    const name = line.startsWith('|') ? line.match(/^\|\s*\*\*(.+?)\*\*/)?.[1].replace(/\.$/, '').trim() : null;
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

/** Every tracker's row names: Map of folder name -> names. */
export function trackerRows(dir = TRACKERS) {
  const rows = new Map();
  for (const slug of readdirSync(dir).sort()) {
    const file = join(dir, slug, 'index.md');
    if (existsSync(file)) rows.set(slug, rowNames(readFileSync(file, 'utf8')));
  }
  return rows;
}

/**
 * Every source the trackers cite, in two groups: the files and drafts this page
 * can read (one entry per file or draft, however many notes link to it), and
 * the count of the others. The list of links comes from the weekly source
 * check's own `collectSources`, so both jobs read the same notes.
 */
export function collectWatchSources(dir = TRACKERS) {
  const slugs = readdirSync(dir)
    .filter((slug) => existsSync(join(dir, slug, 'index.md')))
    .sort();
  const pages = new Map(slugs.map((slug) => [slug, readFileSync(join(dir, slug, 'index.md'), 'utf8')]));
  const rowsOf = new Map(slugs.map((slug) => [slug, citedRows(pages.get(slug))]));
  const readOf = new Map(slugs.map((slug) => [slug, readDays(pages.get(slug))]));
  const byKey = new Map();
  let outOfReach = 0;
  const cited = collectSources(dir).sort((a, b) => (a.url < b.url ? -1 : 1));
  for (const { url, labels, trackers } of cited) {
    const parts = classify(url) ?? classifyPaper(url);
    if (!parts) {
      outOfReach += 1;
      continue;
    }
    const entry = byKey.get(parts.key) ?? { ...parts, labels: [], cited_by: [], cited_revisions: [] };
    delete entry.citedRevision;
    for (const label of labels.map(labelOf)) if (label && !entry.labels.includes(label)) entry.labels.push(label);
    for (const slug of [...trackers].sort()) {
      let by = entry.cited_by.find((c) => c.tracker === slug);
      if (!by) entry.cited_by.push((by = { tracker: slug, rows: [] }));
      for (const row of rowsOf.get(slug)?.get(url) ?? []) if (!by.rows.includes(row)) by.rows.push(row);
      // The day this tracker read the document: the earliest among its notes for it.
      const day = readOf.get(slug)?.get(url);
      if (day && (!by.read || day.read < by.read)) Object.assign(by, { read: day.read, read_from: day.from });
    }
    if (parts.citedRevision && !entry.cited_revisions.includes(parts.citedRevision)) entry.cited_revisions.push(parts.citedRevision);
    if (parts.kind === 'arxiv') {
      // The version a note names, in the link ("/abs/2605.11781v2") or in its words ("arXiv 2605.11781 v2").
      entry.cited_versions ??= [];
      const named = labels.map((label) => label.match(new RegExp(`arXiv[: ]\\s*${parts.id.replace('.', '\\.')},?\\s*(?:v|version )([1-9]\\d?)\\b`))?.[1]).filter(Boolean).map(Number);
      for (const v of [parts.citedVersion, ...named]) if (v && !entry.cited_versions.includes(v)) entry.cited_versions.push(v);
    }
    byKey.set(parts.key, entry);
  }
  const all = [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  const sources = all.filter((s) => s.kind !== 'arxiv');
  const papers = all.filter((s) => s.kind === 'arxiv');
  for (const s of all) {
    // The shortest note names the document; the longer ones add a section or a remark.
    s.labels.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    s.label = s.labels[0] ?? (s.kind === 'github' ? s.path : s.kind === 'arxiv' ? `arXiv:${s.id}` : s.name);
    delete s.labels;
    s.cited_by.sort((a, b) => (a.tracker < b.tracker ? -1 : 1));
    s.cited_revisions.sort();
    if (s.kind !== 'ietf') delete s.cited_revisions;
    if (s.kind === 'arxiv') {
      delete s.citedVersion;
      s.cited_versions.sort((a, b) => a - b);
    }
  }
  return { sources, papers, outOfReach, cited: cited.length };
}

// ---------------------------------------------------------------- reading a reply (pure)

/** Characters that could change how a line is displayed: control characters and direction overrides. */
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** The states of a draft whose expiry date the page lists: one that is still running, or one that ran out. */
export const EXPIRY_STATES = ['Active', 'Expired'];

/** A commit's title: the first line of its message as its author wrote it, cut at TITLE_MAX characters. */
export function commitTitle(message) {
  const line = String(message ?? '').split('\n')[0].replace(UNSAFE, ' ').trim();
  const chars = [...line];
  return chars.length > TITLE_MAX ? `${chars.slice(0, TITLE_MAX - 1).join('')}…` : line;
}

/** GitHub's reply to "the last commit that touched this file": { commit, changed, title }, or an error. */
export function parseCommits(body) {
  const list = JSON.parse(body);
  if (!Array.isArray(list)) throw new Error('unexpected reply');
  if (!list.length) throw new Error('no commit touches this path on this branch (moved or deleted?)');
  const [{ sha, commit }] = list;
  const date = commit?.committer?.date ?? commit?.author?.date;
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) throw new Error('reply has no commit id');
  if (!/^\d{4}-\d{2}-\d{2}T/.test(date ?? '') || Number.isNaN(Date.parse(date))) throw new Error('reply has no commit date');
  return { commit: sha, changed: new Date(date).toISOString().slice(0, 10), title: commitTitle(commit.message) };
}

/**
 * A file's own version line, in the file's words, or null. Only a short list of
 * forms counts, and only near the top of the file:
 *   - front matter: `version: 2`, `status: Draft`
 *   - a line such as "**Version**: 0.1-draft", "Protocol Version: 2", "Status: Draft"
 *   - a data file's `version: "2026-04-17"`
 *   - a version in the title: "# Agentic Payment Protocol (v0.2)"
 * Anything else gives null: no version is ever worked out or guessed.
 */
export function versionLine(text) {
  const lines = String(text ?? '').replace(/^\ufeff/, '').replace(/\r\n/g, '\n').split('\n');
  let top = lines.slice(0, VERSION_LINES);
  if (lines[0]?.trim() === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) top = lines.slice(0, Math.max(end, VERSION_LINES));
  }
  const found = { version: null, status: null };
  for (const raw of top) {
    const indent = raw.match(/^\s*/)[0].length;
    for (const part of raw.replace(UNSAFE, ' ').replace(/[*`"']/g, '').split(' · ')) {
      const m = part.trim().match(/^((?:protocol |spec |specification )?version|status)\s*:\s*(.+?)[\s,]*$/i);
      if (!m) continue;
      const [, key, value] = m;
      if (/version/i.test(key)) {
        if (!found.version && indent <= 4 && /^v?[A-Za-z0-9][\w.-]{0,30}$/.test(value) && /\d/.test(value)) found.version = `${key}: ${value}`;
      } else if (!found.status && indent === 0 && /^[A-Za-z][A-Za-z -]{0,40}$/.test(value)) {
        found.status = `${key}: ${value}`;
      }
    }
  }
  if (!found.version) {
    const title = top.find((line) => /^#\s/.test(line))?.replace(UNSAFE, ' ');
    const m = title?.match(/(?:^|[\s(])(v\d+(?:\.\d+){0,3}(?:-[a-z0-9]+)?)(?=$|[\s),.:])/i);
    if (m) found.version = m[1];
  }
  const line = [found.version, found.status].filter(Boolean).join(', ');
  return line ? line.slice(0, VERSION_MAX) : null;
}

/**
 * The datatracker's reply for one draft (its doc.json): { revision, changed,
 * state }, or an error. When the reply carries the day the draft expires, and
 * that day is a real date after the revision's own, `expires` is added. A reply
 * without one, or with one that makes no sense, gives no `expires`: an expiry
 * date is never worked out from the revision's date.
 */
export function parseDraft(body, name) {
  const doc = JSON.parse(body);
  if (doc?.name !== name) throw new Error('reply is for another document');
  if (!/^\d{2}$/.test(doc.rev ?? '')) throw new Error('reply has no revision number');
  const entry = Array.isArray(doc.rev_history) ? doc.rev_history.find((r) => r?.name === name && r?.rev === doc.rev) : null;
  const date = String(entry?.published ?? doc.time ?? '').match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (!date || Number.isNaN(Date.parse(date))) throw new Error('reply has no date for the current revision');
  const state = typeof doc.state === 'string' && /^[A-Za-z][A-Za-z -]{0,40}$/.test(doc.state) ? doc.state : null;
  const expires = typeof doc.expires === 'string' ? doc.expires.match(/^\d{4}-\d{2}-\d{2}(?=$|[T ])/)?.[0] : null;
  return { revision: doc.rev, changed: date, state, ...(isDay(expires) && expires > date ? { expires } : {}) };
}

/**
 * arXiv's reply for a list of papers (an Atom feed from its public API): for
 * each paper asked for, { version, changed, first }: the number of its current
 * version, the UTC day that version is dated, and the day of the first one.
 * A paper the reply leaves out, or whose entry makes no sense, is left out of
 * the result: it is never guessed. Titles and abstracts are not kept.
 */
export function parsePapers(body, ids) {
  const found = new Map();
  for (const [, entry] of String(body).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = entry.match(/<id>\s*https?:\/\/arxiv\.org\/abs\/(\d{4}\.\d{4,5})v([1-9]\d?)\s*<\/id>/);
    if (!id || !ids.includes(id[1]) || found.has(id[1])) continue;
    const dayOf = (tag) => entry.match(new RegExp(`<${tag}>\\s*(\\d{4}-\\d{2}-\\d{2})T[0-9:.]+Z\\s*</${tag}>`))?.[1];
    const changed = dayOf('updated');
    const first = dayOf('published');
    if (!isDay(changed) || !isDay(first) || first > changed) continue;
    const version = Number(id[2]);
    if (version === 1 && first !== changed) continue;
    found.set(id[1], { version, changed, first });
  }
  return found;
}

/** Every paper in one request: arXiv asks for few requests, and one is enough. */
export async function readPapers(papers, http) {
  const ids = papers.map((p) => p.id);
  const res = await http(`https://export.arxiv.org/api/query?id_list=${ids.join(',')}&max_results=${ids.length}`, { accept: 'application/atom+xml' });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return parsePapers(res.body, ids);
}

/**
 * GitHub's reply for one pull request or issue (its "issues" endpoint, which
 * answers for both): { state, title, updated }, or an error. `state` is open,
 * merged or closed; `updated` is the UTC day of the last activity GitHub
 * records. The reply must be for the number and the kind that were asked for.
 */
export function parseProposal(body, proposal) {
  const item = JSON.parse(body);
  if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('unexpected reply');
  if (item.number !== proposal.number) throw new Error('reply is for another number');
  const isPull = item.pull_request !== undefined && item.pull_request !== null;
  if (isPull !== (proposal.kind === 'pull')) throw new Error(isPull ? 'the link says issue, the reply is a pull request' : 'the link says pull request, the reply is an issue');
  if (item.state !== 'open' && item.state !== 'closed') throw new Error('reply has no state');
  const merged = isPull ? item.pull_request.merged_at : null;
  if (merged !== null && merged !== undefined && (typeof merged !== 'string' || Number.isNaN(Date.parse(merged)))) throw new Error('reply has an unreadable merge date');
  if (merged && item.state !== 'closed') throw new Error('reply says merged and open');
  if (isPull && item.state === 'closed' && merged === undefined) throw new Error('reply does not say whether it was merged');
  if (!/^\d{4}-\d{2}-\d{2}T/.test(item.updated_at ?? '') || Number.isNaN(Date.parse(item.updated_at))) throw new Error('reply has no date of last activity');
  if (typeof item.title !== 'string') throw new Error('reply has no title');
  return { state: merged ? 'merged' : item.state, title: commitTitle(item.title), updated: new Date(item.updated_at).toISOString().slice(0, 10) };
}

// ---------------------------------------------------------------- reading the sources (fetcher injected)

/** An error that means "stop asking this host": its rate limit is used up. */
class RateLimited extends Error {}

const githubApi = (source, rest) =>
  `https://api.github.com/repos/${source.owner}/${source.repo}/${rest}`;

/** One request to GitHub's API: the reply's text, or an error. A used-up rate limit is its own kind of error. */
async function askGithub(http, url, accept) {
  const res = await http(url, { accept, 'x-github-api-version': '2022-11-28' });
  const left = res.headers?.['x-ratelimit-remaining'];
  if (res.status === 429 || (res.status === 403 && (left === '0' || res.headers?.['retry-after']))) throw new RateLimited('rate limit reached');
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return res.body;
}

/** One pull request or issue: one request to GitHub. */
export async function readProposal(proposal, http) {
  return parseProposal(await askGithub(http, githubApi(proposal, `issues/${proposal.number}`), 'application/vnd.github+json'), proposal);
}

/**
 * One file on GitHub: one request for its last commit, and one more for its
 * content, skipped when that commit is the one already on record (the same
 * commit means the same file, so the version line can't have changed).
 */
export async function readGithubFile(source, previous, http) {
  const path = source.path.split('/').map(encodeURIComponent).join('/');
  const ask = (url, accept) => askGithub(http, url, accept);
  const last = parseCommits(await ask(githubApi(source, `commits?path=${path}&sha=${encodeURIComponent(source.ref)}&per_page=1`), 'application/vnd.github+json'));
  if (previous?.commit === last.commit && previous.ok) return { ...last, version: previous.version ?? null };
  const content = await ask(githubApi(source, `contents/${path}?ref=${encodeURIComponent(source.ref)}`), 'application/vnd.github.raw+json');
  return { ...last, version: versionLine(content) };
}

/** One draft: one request to the datatracker. */
export async function readDraft(source, http) {
  const res = await http(`https://datatracker.ietf.org/doc/${source.name}/doc.json`, { accept: 'application/json' });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return parseDraft(res.body, source.name);
}

/**
 * The data file: every source with what was read now, or, for one that couldn't
 * be read, what the last good read found. `now` is an ISO timestamp.
 *
 * Per source: `ok` says whether this run read it; `last_read` is when it was
 * last read successfully (null if never). A failed source keeps the signal
 * fields of its last good read and gains `error`, the reason in a few words.
 * The proposals of the hand-kept list (`proposals`, each with the parts of its
 * link) are read the same way and kept under `proposals`, by the same rule.
 */
export async function collect({ sources, papers = [], outOfReach, cited, proposals = [] }, previous, http, now) {
  const before = new Map((previous?.sources ?? []).map((s) => [s.key, s]));
  const stopped = new Map(); // host kind -> reason, once its rate limit is used up
  const out = [];
  for (const source of sources) {
    const prev = before.get(source.key);
    const base =
      source.kind === 'github'
        ? { key: source.key, kind: 'github', label: source.label, owner: source.owner, repo: source.repo, ref: source.ref, path: source.path }
        : { key: source.key, kind: 'ietf', label: source.label, name: source.name, cited_revisions: source.cited_revisions };
    const fields = source.kind === 'github' ? ['commit', 'changed', 'title', 'version'] : ['revision', 'changed', 'state', 'expires'];
    let read = null;
    let error = stopped.get(source.kind) ?? null;
    if (!error) {
      try {
        read = source.kind === 'github' ? await readGithubFile(source, prev, http) : await readDraft(source, http);
      } catch (e) {
        error = e.name === 'TimeoutError' ? 'timed out' : String(e.message).replace(UNSAFE, ' ').slice(0, 120);
        if (e instanceof RateLimited) stopped.set(source.kind, error);
      }
    }
    const signal = read ?? (prev?.last_read ? Object.fromEntries(fields.filter((f) => f in prev).map((f) => [f, prev[f]])) : {});
    const entry = { ...base, ...Object.fromEntries(fields.filter((f) => f in signal).map((f) => [f, signal[f]])) };
    entry.ok = Boolean(read);
    entry.last_read = read ? now : (prev?.last_read ?? null);
    if (!read) entry.error = error;
    entry.cited_by = source.cited_by;
    out.push(entry);
  }
  const data = { generated: now, cited_sources: cited, out_of_reach: outOfReach, sources: out };
  if (proposals.length) await collectProposals(data, proposals, previous, http, now, stopped);
  if (papers.length) await collectPapers(data, papers, previous, http, now);
  return data;
}

/** The papers on arXiv that the trackers cite, kept under `papers` by the same rule as the sources. */
async function collectPapers(data, papers, previous, http, now) {
  const before = new Map((previous?.papers ?? []).map((p) => [p.key, p]));
  const fields = ['version', 'changed', 'first'];
  let read = null;
  let failure = null;
  try {
    read = await readPapers(papers, http);
  } catch (e) {
    failure = e.name === 'TimeoutError' ? 'timed out' : String(e.message).replace(UNSAFE, ' ').slice(0, 120);
  }
  data.papers = papers.map((paper) => {
    const prev = before.get(paper.key);
    const now_ = read?.get(paper.id) ?? null;
    const signal = now_ ?? (prev?.last_read ? Object.fromEntries(fields.filter((f) => f in prev).map((f) => [f, prev[f]])) : {});
    const entry = { key: paper.key, kind: 'arxiv', label: paper.label, id: paper.id, cited_versions: paper.cited_versions, ...signal };
    entry.ok = Boolean(now_);
    entry.last_read = now_ ? now : (prev?.last_read ?? null);
    if (!now_) entry.error = failure ?? 'not in the reply, or its entry made no sense';
    entry.cited_by = paper.cited_by;
    return entry;
  });
}

async function collectProposals(data, proposals, previous, http, now, stopped) {

  // The proposals, after the sources: a used-up rate limit stops these too.
  const proposalsBefore = new Map((previous?.proposals ?? []).map((p) => [p.key, p]));
  const fields = ['state', 'title', 'updated'];
  data.proposals = [];
  for (const proposal of [...proposals].sort((a, b) => (a.key < b.key ? -1 : 1))) {
    const prev = proposalsBefore.get(proposal.key);
    let read = null;
    let error = stopped.get('github') ?? null;
    if (!error) {
      try {
        read = await readProposal(proposal, http);
      } catch (e) {
        error = e.name === 'TimeoutError' ? 'timed out' : String(e.message).replace(UNSAFE, ' ').slice(0, 120);
        if (e instanceof RateLimited) stopped.set('github', error);
      }
    }
    const signal = read ?? (prev?.last_read ? Object.fromEntries(fields.filter((f) => f in prev).map((f) => [f, prev[f]])) : {});
    const entry = { key: proposal.key, kind: proposal.kind, owner: proposal.owner, repo: proposal.repo, number: proposal.number, ...signal };
    entry.ok = Boolean(read);
    entry.last_read = read ? now : (prev?.last_read ?? null);
    if (!read) entry.error = error;
    data.proposals.push(entry);
  }
}

/** The data file as text: the same data always gives the same bytes. */
export const serialize = (data) => `${JSON.stringify(data, null, 2)}\n`;

// ---------------------------------------------------------------- the run's summary (pure)

const day = (iso) => String(iso ?? '').slice(0, 10);
/** Text from a source inside Markdown: as code, so it can't become a link, a mention or markup. */
const quoted = (text) => `\`${String(text).replace(/`/g, "'")}\``;
const stateOf = (s) => (s.kind === 'github' ? `commit ${String(s.commit).slice(0, 7)} of ${s.changed}${s.title ? `, titled ${quoted(s.title)}` : ''}` : `revision ${s.revision} of ${s.changed}`);

/** What this run found, compared with the last one, as Markdown for the job's summary. */
export function summarize(previous, data) {
  const before = new Map((previous?.sources ?? []).map((s) => [s.key, s]));
  const name = (s) => `${quoted(s.label)} (${s.kind === 'github' ? `${s.owner}/${s.repo}, ${s.path}` : s.name})`;
  const changed = [];
  const fresh = [];
  const failed = [];
  const behind = [];
  for (const s of data.sources) {
    const prev = before.get(s.key);
    if (!s.ok) failed.push(`- ${name(s)}: ${s.error}${s.last_read ? `; kept the state read on ${day(s.last_read)}` : '; never read, so nothing is shown for it'}`);
    else if (!prev?.last_read) fresh.push(`- ${name(s)}: ${stateOf(s)}${s.version ? `, version line ${quoted(s.version)}` : ''}`);
    else {
      const id = s.kind === 'github' ? 'commit' : 'revision';
      const notes = [];
      if (prev[id] !== s[id]) notes.push(`now ${stateOf(s)} (was ${s.kind === 'github' ? String(prev.commit).slice(0, 7) : prev.revision})`);
      if (s.kind === 'github' && (prev.version ?? null) !== (s.version ?? null)) notes.push(`version line ${s.version ? quoted(s.version) : 'gone'} (was ${prev.version ? quoted(prev.version) : 'none'})`);
      if (s.kind === 'ietf' && (prev.state ?? null) !== (s.state ?? null)) notes.push(`state ${s.state ?? 'not given'} (was ${prev.state ?? 'not given'})`);
      if (notes.length) changed.push(`- ${name(s)}: ${notes.join('; ')}`);
    }
    const old = s.kind === 'ietf' && s.revision ? s.cited_revisions.filter((r) => r !== s.revision) : [];
    if (old.length) behind.push(`- ${name(s)}: a tracker cites revision ${old.join(', ')}; the latest is ${s.revision}`);
  }
  // A draft's expiry date: new or moved, and the ones the page leaves out.
  const expiry = [];
  for (const s of data.sources.filter((x) => x.kind === 'ietf' && x.ok)) {
    const prev = before.get(s.key);
    if (prev?.last_read && (prev.expires ?? null) !== (s.expires ?? null)) expiry.push(`- ${name(s)}: expires ${s.expires ?? 'not given'} (was ${prev.expires ?? 'not given'})`);
    if (s.expires && !EXPIRY_STATES.includes(s.state)) expiry.push(`- ${name(s)}: the reply gives ${s.expires} as its expiry, but its state is ${s.state ? quoted(s.state) : 'not given'}, so the page does not list that date`);
  }
  // The hand-kept proposals.
  const proposalsBefore = new Map((previous?.proposals ?? []).map((p) => [p.key, p]));
  const proposals = [];
  for (const p of data.proposals ?? []) {
    const prev = proposalsBefore.get(p.key);
    const what = `${p.owner}/${p.repo}, ${p.kind === 'pull' ? 'pull request' : 'issue'} ${p.number}`;
    const state = () => `${p.state}, last activity ${p.updated}${p.title ? `, titled ${quoted(p.title)}` : ''}`;
    if (!p.ok) proposals.push(`- ${what}: could not be read (${p.error})${p.last_read ? `; kept the state read on ${day(p.last_read)}` : '; never read, so no state is shown for it'}`);
    else if (!prev?.last_read) proposals.push(`- ${what}: read for the first time: ${state()}`);
    else if (prev.state !== p.state || prev.title !== p.title || prev.updated !== p.updated) proposals.push(`- ${what}: now ${state()} (was ${prev.state}, last activity ${prev.updated})`);
    else proposals.push(`- ${what}: no change (${p.state}, last activity ${p.updated})`);
  }
  const papersBefore = new Map((previous?.papers ?? []).map((p) => [p.key, p]));
  const papers = [];
  for (const p of data.papers ?? []) {
    const prev = papersBefore.get(p.key);
    const what = `${quoted(p.label)} (arXiv:${p.id})`;
    if (!p.ok) papers.push(`- ${what}: could not be read (${p.error})${p.last_read ? `; kept the version read on ${day(p.last_read)}` : '; never read, so no version is shown for it'}`);
    else if (!prev?.last_read) papers.push(`- ${what}: read for the first time: version ${p.version} of ${p.changed}`);
    else if (prev.version !== p.version || prev.changed !== p.changed) papers.push(`- ${what}: now version ${p.version} of ${p.changed} (was version ${prev.version} of ${prev.changed})`);
  }
  const files = data.sources.filter((s) => s.kind === 'github').length;
  const section = (title, lines, none) => [`### ${title}`, '', lines.length ? lines.join('\n') : none, ''];
  return [
    `Run of ${data.generated}: ${files} repository files and ${data.sources.length - files} drafts, from ${data.cited_sources} cited sources (${data.out_of_reach} are outside this page's reach). ${changed.length} changed, ${fresh.length} read for the first time, ${failed.length} could not be read.`,
    '',
    ...section('Changed since the last run', changed, 'Nothing.'),
    ...section('Could not be read', failed, 'None.'),
    ...section('Cited revision is not the latest', behind, 'None.'),
    ...section('Draft expiry dates', expiry, 'No change.'),
    ...section('Open proposals to watch', proposals, 'None on the list.'),
    ...section(`Papers on arXiv (${(data.papers ?? []).length} cited)`, papers, (data.papers ?? []).length ? 'No new version.' : 'None cited.'),
    ...section('Read for the first time', fresh, 'None.'),
    'Commit titles, version lines and the titles of pull requests and issues are quotations from their sources. Nothing was committed to the repository.',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------- the command

/** The real fetcher. The token, when there is one, goes to api.github.com and nowhere else. */
async function httpGet(url, headers = {}) {
  const token = process.env.GITHUB_TOKEN;
  const auth = token && new URL(url).hostname === 'api.github.com' ? { authorization: `Bearer ${token}` } : {};
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': 'personal-site watch job', ...headers, ...auth },
  });
  return {
    status: res.status,
    headers: { 'x-ratelimit-remaining': res.headers.get('x-ratelimit-remaining'), 'retry-after': res.headers.get('retry-after') },
    body: await res.text(),
  };
}

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

async function main() {
  const args = process.argv.slice(2);
  const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
  const dryRun = args.includes('--dry-run');
  const out = option('--out', DATA_FILE);
  const previous = readJson(option('--previous', out));
  const cited = collectWatchSources(option('--trackers', TRACKERS));
  // The hand-kept list of proposals. A list that isn't in order stops the run: nothing is read from a link nobody reviewed.
  const proposals = loadProposals(option('--proposals', PROPOSALS_FILE));
  if (proposals.problems.length) throw new Error(proposals.problems.join('\n'));
  const data = await collect({ ...cited, proposals: proposals.items }, previous, httpGet, new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'));
  const summary = summarize(previous, data);
  for (const s of [...data.sources, ...(data.proposals ?? []), ...(data.papers ?? [])]) console.log(`${s.ok ? 'ok    ' : 'FAILED'} ${s.key}${s.ok ? '' : ` (${s.error})`}`);
  if (dryRun) {
    console.log(`\n--- would write ${out}:\n${serialize(data)}`);
  } else {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, serialize(data));
    if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, `# Watch page: daily read\n\n${summary}`);
  }
  console.log(`\n${summary}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
