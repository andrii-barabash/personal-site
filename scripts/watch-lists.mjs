// The two hand-kept lists behind /watch/: data/watch-dates.json ("Dates that
// are coming") and data/watch-proposals.json ("Open proposals to watch").
// A person writes them and they change only through a reviewed pull request.
// This file reads them and says what is wrong with them. The build stops on
// any problem, and `npm run check` (check 22) looks again. See "Watch page" in
// the README.
//
// Everything here is pure except the two `load...` functions, which read a file.

import { existsSync, readFileSync } from 'node:fs';

export const DATES_FILE = 'data/watch-dates.json';
export const PROPOSALS_FILE = 'data/watch-proposals.json';

export const SHORT_MAX = 32; // characters of a date's label on the timeline
export const QUOTE_MAX_WORDS = 14; // words a hand-kept line may quote from a source

const DAY_MS = 86_400_000;

/** A real calendar day written YYYY-MM-DD. "2027-02-30" is not one. */
export function isDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** Days from one day to another, both YYYY-MM-DD: 1 from Dec 31 to Jan 1. */
export const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** The day `n` days after `iso` (before it, when `n` is negative). */
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** The UTC day of a moment: the page's dates are all in UTC. */
export const utcDay = (date = new Date()) => date.toISOString().slice(0, 10);

/**
 * A GitHub pull request or issue, from its link, or null for any other link.
 * Only the plain form counts: https://github.com/<owner>/<repo>/pull/<number>
 * or .../issues/<number>, with nothing after the number.
 */
export function classifyProposal(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== 'github.com' || u.search || u.hash || u.username || u.port) return null;
  const m = u.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/(pull|issues)\/([1-9]\d{0,8})$/);
  if (!m) return null;
  const [, owner, repo, word, number] = m;
  if ([owner, repo].some((part) => part === '.' || part === '..')) return null;
  return { kind: word === 'pull' ? 'pull' : 'issue', key: `github:${owner}/${repo}#${number}`, owner, repo, number: Number(number) };
}

/** A proposal's link, built from its parts. */
export const proposalUrl = (p) => `https://github.com/${p.owner}/${p.repo}/${p.kind === 'pull' ? 'pull' : 'issues'}/${p.number}`;

const isText = (value, max) => typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);

function isHttps(value) {
  try {
    return typeof value === 'string' && new URL(value).protocol === 'https:' && !/\s/.test(value);
  } catch {
    return false;
  }
}

/** What is wrong with a line a person wrote: a long quotation, a dash the site doesn't use, more than one sentence. */
function sentenceProblems(text) {
  const problems = [];
  if (!/[.!?]$/.test(text)) problems.push('does not end as a sentence');
  if (/[.!?]\s+[A-Z]/.test(text.replace(/\b(?:U\.S\.|St\.|No\.|vs\.|Inc\.|Co\.) /g, ''))) problems.push('is more than one sentence');
  if (text.includes('\u2014')) problems.push('has an em dash');
  const quotes = [...text.matchAll(/"([^"]*)"|\u201c([^\u201d]*)\u201d/g)].map((m) => m[1] ?? m[2]);
  if ((text.match(/"/g) ?? []).length % 2) problems.push('has an unclosed quotation mark');
  for (const quote of quotes) {
    const words = quote.trim().split(/\s+/).filter(Boolean).length;
    if (words > QUOTE_MAX_WORDS) problems.push(`quotes ${words} words, at most ${QUOTE_MAX_WORDS}`);
  }
  return problems;
}

/** The optional link to a tracker and one of its rows. */
function bearsOnProblems(item) {
  const problems = [];
  if ('tracker' in item && !(typeof item.tracker === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.tracker))) problems.push('"tracker" is not a tracker\'s folder name');
  if ('row' in item && !isText(item.row, 120)) problems.push('"row" is not a row name');
  if ('row' in item && !('tracker' in item)) problems.push('names a row without a tracker');
  return problems;
}

const unknownKeys = (item, known) => Object.keys(item).filter((key) => !known.includes(key)).map((key) => `has an unknown field "${key}"`);

/**
 * The list of dates as written, checked: { items, problems }. `problems` are
 * sentences for a person; when there are any, nothing may be shown.
 *
 * An item: `id`, `date`, `short` (the label on the timeline), `what` (one plain
 * sentence), `who` (who it concerns), `sources` (one or more, each with `label`,
 * `url` and `read`, the day the source was read), and optionally `tracker` and
 * `row`. When two sources give different dates for the same event, each source
 * carries its own `date`, and the item's `date` is the earliest of them.
 */
export function checkDates(json) {
  const problems = [];
  const list = json?.dates;
  if (!Array.isArray(list)) return { items: [], problems: [`${DATES_FILE}: no "dates" list`] };
  const seen = new Set();
  list.forEach((item, i) => {
    const name = `${DATES_FILE}: item ${i + 1}${typeof item?.id === 'string' ? ` ("${item.id.slice(0, 60)}")` : ''}`;
    const say = (what) => problems.push(`${name} ${what}`);
    if (!item || typeof item !== 'object' || Array.isArray(item)) return say('is not an object');
    unknownKeys(item, ['id', 'date', 'short', 'what', 'who', 'sources', 'tracker', 'row']).forEach(say);
    if (typeof item.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || item.id.length > 60) say('has no "id" made of lower-case letters, digits and hyphens');
    else if (seen.has(item.id)) say('uses an "id" that another item has');
    else seen.add(item.id);
    if (!isDay(item.date)) say(`has a malformed "date": ${JSON.stringify(item.date)} (write YYYY-MM-DD)`);
    if (!isText(item.short, SHORT_MAX)) say(`has no "short" label of at most ${SHORT_MAX} characters`);
    if (!isText(item.what, 240)) say('has no "what" sentence of at most 240 characters');
    else sentenceProblems(item.what).forEach((p) => say(`"what" ${p}`));
    if (!isText(item.who, 120)) say('does not say "who" it concerns');
    bearsOnProblems(item).forEach(say);
    if (!Array.isArray(item.sources) || !item.sources.length) return say('has no source');
    const urls = new Set();
    item.sources.forEach((source, n) => {
      const at = (what) => say(`source ${n + 1} ${what}`);
      if (!source || typeof source !== 'object' || Array.isArray(source)) return at('is not an object');
      unknownKeys(source, ['label', 'url', 'read', 'date']).forEach(at);
      if (!isText(source.label, 240)) at('has no "label"');
      if (!isHttps(source.url)) at('has no https link in "url"');
      else if (urls.has(source.url)) at('repeats another source\'s link');
      else urls.add(source.url);
      if (!isDay(source.read)) at(`has a malformed "read" date: ${JSON.stringify(source.read)} (write YYYY-MM-DD)`);
      if ('date' in source && !isDay(source.date)) at(`has a malformed "date": ${JSON.stringify(source.date)} (write YYYY-MM-DD)`);
    });
    const own = item.sources.filter((s) => s && isDay(s.date));
    if (own.length && own.length !== item.sources.length) say('gives a date for some sources and not for others');
    if (own.length && own.length === item.sources.length && isDay(item.date)) {
      const days = own.map((s) => s.date).sort();
      if (days[0] === days.at(-1)) say('gives each source its own date, but they are all the same; drop them');
      else if (item.date !== days[0]) say(`has sources that give different dates, so its "date" must be the earliest of them, ${days[0]}`);
    }
  });
  return { items: problems.length ? [] : list, problems };
}

/**
 * The list of proposals as written, checked: { items, problems }. An item:
 * `url` (a GitHub pull request or issue), `what` (one plain sentence on what it
 * would change), `read` (the day a person read the proposal to write that
 * sentence), and optionally `tracker` and `row`. Each item comes back with the
 * parts of its link (`kind`, `key`, `owner`, `repo`, `number`).
 */
export function checkProposals(json) {
  const problems = [];
  const list = json?.proposals;
  if (!Array.isArray(list)) return { items: [], problems: [`${PROPOSALS_FILE}: no "proposals" list`] };
  const seen = new Set();
  const items = [];
  list.forEach((item, i) => {
    const name = `${PROPOSALS_FILE}: item ${i + 1}`;
    const say = (what) => problems.push(`${name} ${what}`);
    if (!item || typeof item !== 'object' || Array.isArray(item)) return say('is not an object');
    unknownKeys(item, ['url', 'what', 'read', 'tracker', 'row']).forEach(say);
    const parts = classifyProposal(item.url);
    if (!parts) say('has no link to a GitHub pull request or issue in "url" (https://github.com/<owner>/<repo>/pull/<number> or .../issues/<number>)');
    else if (seen.has(parts.key)) say('repeats another item\'s link');
    else seen.add(parts.key);
    if (!isText(item.what, 240)) say('has no "what" sentence of at most 240 characters');
    else sentenceProblems(item.what).forEach((p) => say(`"what" ${p}`));
    if (!isDay(item.read)) say(`has a malformed "read" date: ${JSON.stringify(item.read)} (write YYYY-MM-DD)`);
    bearsOnProblems(item).forEach(say);
    if (parts) items.push({ ...item, ...parts });
  });
  return { items: problems.length ? [] : items, problems };
}

function readList(file, check, empty) {
  if (!existsSync(file)) return check(empty);
  let json;
  try {
    json = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    return { items: [], problems: [`${file}: ${error.message}`] };
  }
  return check(json);
}

/** data/watch-dates.json, checked. A missing file is an empty list. */
export const loadDates = (file = DATES_FILE) => readList(file, checkDates, { dates: [] });

/** data/watch-proposals.json, checked. A missing file is an empty list. */
export const loadProposals = (file = PROPOSALS_FILE) => readList(file, checkProposals, { proposals: [] });
