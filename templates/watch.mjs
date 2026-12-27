import { esc, trackerName } from './util.mjs';
import { EXPIRY_STATES, linksOf, paperLinks } from '../scripts/watch.mjs';
import { addDays, daysBetween, isDay as isRealDay, proposalUrl } from '../scripts/watch-lists.mjs';

// /watch/, "Agent payments: what changed". From the top: three numbers for
// this week, the dates that are coming (a timeline and a list), the open
// proposals, and the last change to each specification document the trackers
// cite. Code reads the sources (scripts/watch.mjs) into data/watch.json; two
// short lists are kept by hand (scripts/watch-lists.mjs). The page has no
// script: the build renders the files as they stand, and every count of days
// is worked out on the day of the build and says so. See "Watch page" in the
// README.

export const WATCH_TITLE = 'Agent payments: what changed';
/** The words a source that couldn't be read carries, checked by `npm run check`. */
export const UNREAD_WORDS = 'Could not be read today';
export const NO_DATA_WORDS = 'No data yet';

/** The page's three files (templates/watch-files.mjs), made only once the page has data. */
export const WATCH_FEED = '/watch/feed.xml';
export const WATCH_JSON = '/watch/watch.json';
export const WATCH_CSV = '/watch/watch.csv';
/** The license for the data file and the CSV: the same one as the trackers' tables. */
export const WATCH_LICENSE = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
/** What the license doesn't cover, said wherever the license is named. */
export const QUOTED_WORDS = "The titles and version lines they quote are their authors' own words and are not covered.";

export const STALE_DAYS = 3; // older than this on the day of the build, the data gives no numbers for "this week"
export const WEEK_DAYS = 7; // "this week": the day of the last read and the six days before it
export const SOON_DAYS = 30; // dates counted as coming soon, from the day of the build
export const TIMELINE_DAYS = 90; // the days the timeline shows, from the day of the build
export const PASSED_DAYS = 30; // how long a date that has passed stays on the page

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isStamp = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) && !Number.isNaN(Date.parse(value));

/** "2026-12-26" -> "Dec 26, 2026" */
const dayText = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
/** "2027-01-14" -> "Jan 14", for the timeline, where the year is on the axis. */
const shortDay = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
const day = (iso) => `<time datetime="${iso.slice(0, 10)}">${dayText(iso.slice(0, 10))}</time>`;
/** "2026-12-26T21:08:02Z" -> "Dec 26, 2026 at 21:08 UTC" */
const stamp = (iso) => `<time datetime="${iso}">${dayText(iso.slice(0, 10))} at ${iso.slice(11, 16)} UTC</time>`;

/** The one-line citation, shown on the page and carried in the data file. */
export function watchCitation(site, view) {
  return `${site.name}, "${WATCH_TITLE}", ${site.url.replace(/^https:\/\//, '')}/watch/, data generated ${dayText(view.generated.slice(0, 10))}.`;
}

/** The state the data file holds for a source, or null when it holds none or the entry isn't in the expected form. */
function stateOf(source, entry) {
  if (!entry || entry.kind !== source.kind || !isStamp(entry.last_read) || !isDay(entry.changed)) return null;
  if (source.kind === 'github') {
    if (!/^[0-9a-f]{40}$/.test(entry.commit ?? '')) return null;
    return { commit: entry.commit, title: typeof entry.title === 'string' ? entry.title : '', version: typeof entry.version === 'string' ? entry.version : null };
  }
  if (!/^\d{2}$/.test(entry.revision ?? '')) return null;
  // An expiry date that isn't a real day after the revision's own is not shown at all.
  const expires = isRealDay(entry.expires) && entry.expires > entry.changed ? entry.expires : null;
  return { revision: entry.revision, state: typeof entry.state === 'string' ? entry.state : null, expires };
}

/** The state the data file holds for a proposal, or null when it holds none or the entry isn't in the expected form. */
function proposalStateOf(entry) {
  if (!entry || !isStamp(entry.last_read) || !['open', 'merged', 'closed'].includes(entry.state) || !isRealDay(entry.updated)) return null;
  if (entry.updated > entry.last_read.slice(0, 10)) return null;
  return { state: entry.state, title: typeof entry.title === 'string' ? entry.title : '', updated: entry.updated, ok: entry.ok === true, lastRead: entry.last_read };
}

/**
 * "This week": three counts, or the reason there are none.
 *
 * - `changed`: documents whose last change falls in the week that ends on the
 *   day of the last read (that day and the six before it, in UTC);
 * - `revisions`: the IETF drafts among them, each a new revision;
 * - `soon`: dated items from the day of the build to 30 days after it.
 *
 * The first two can only be as fresh as the last read, so their week ends on
 * that day; the third is counted from the day of the build, like every count of
 * days on the page. Data read more than STALE_DAYS before the build, or dated
 * after it, gives no numbers.
 */
export function stripView({ generated, lines, coming, today }) {
  if (!generated || !today) return { state: 'none' };
  const read = generated.slice(0, 10);
  const age = daysBetween(read, today);
  if (age > STALE_DAYS || age < 0) return { state: 'stale', read, today, age };
  const week = { from: addDays(read, -(WEEK_DAYS - 1)), to: read };
  const inWeek = (line) => line.changed >= week.from && line.changed <= week.to;
  const drafts = lines.filter((line) => line.kind === 'ietf');
  const soon = { from: today, to: addDays(today, SOON_DAYS) };
  return {
    state: 'ok',
    read,
    today,
    week,
    changed: { count: lines.filter(inWeek).length, of: lines.length },
    revisions: { count: drafts.filter(inWeek).length, of: drafts.length },
    soon: { ...soon, count: coming.filter((item) => item.days.some((d) => d >= soon.from && d <= soon.to)).length },
  };
}

/**
 * The dated items, sorted for the page as of `today` (the day of the build):
 *
 * - `coming`: every item with a date today or later, soonest first. `at` is its
 *   next date; `onTimeline` says whether that falls in the next 90 days;
 * - `passed`: items whose last date is 1 to 30 days back, latest first.
 *
 * An item older than that is in neither list. An item whose sources give
 * different dates is listed once; it counts as coming until the later date has
 * passed.
 */
export function datedView(items, today) {
  const coming = [];
  const passed = [];
  for (const item of items) {
    const last = item.days.at(-1);
    if (last >= today) {
      const at = item.days.find((d) => d >= today);
      coming.push({ ...item, at, onTimeline: daysBetween(today, at) <= TIMELINE_DAYS });
    } else if (daysBetween(last, today) <= PASSED_DAYS) passed.push({ ...item, at: last });
  }
  const order = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1);
  coming.sort(order);
  passed.sort((a, b) => -order(a, b));
  return { coming, passed };
}

/** A hand-kept date in the form the page uses: its days in order, and whether its sources disagree. */
function handDate(item, bearsOn) {
  const days = [...new Set(item.sources.map((s) => s.date ?? item.date))].sort();
  return {
    id: item.id,
    hand: true,
    ok: true,
    days,
    differ: days.length > 1,
    short: item.short,
    what: item.what,
    who: item.who,
    sources: item.sources.map((s) => ({ label: s.label, url: s.url, read: s.read, date: s.date ?? item.date })),
    bearsOn,
  };
}

/** The day a cited draft expires, as a dated item: read by code, never entered by hand. */
function expiryDate(line) {
  return {
    id: `${line.owner}-expires`,
    hand: false,
    ok: line.ok,
    days: [line.expires],
    differ: false,
    short: `Draft expires: ${line.owner.replace(/^draft-[a-z0-9]+-/, '')}`,
    what: `The Internet-Draft ${line.owner}, revision ${line.revision}, expires unless a newer revision is published first.`,
    who: 'People who build on this draft',
    sources: [{ label: `IETF Datatracker, ${line.owner}`, url: line.links.document, read: line.lastRead.slice(0, 10), date: line.expires }],
    bearsOn: line.citedBy,
  };
}

/**
 * What the page shows. `cited` is the files and drafts the trackers cite today
 * (`collectWatchSources`); `data` is the data file, or null when there is
 * none; `trackers` is the trackers on the site. In `more`: `today`, the UTC day
 * of the build, from which days are counted; `dates` and `proposals`, the two
 * hand-kept lists, already checked; `rows`, each tracker's row names.
 *
 * A document's label, its links and the trackers that cite it always come from
 * the trackers as they are now; only what was read (commit, title, version,
 * revision, dates, a proposal's state) comes from the data file. A document
 * the data file has no state for is listed apart, as not read yet. Newest
 * change first.
 *
 * `problems` lists what stops the build: a hand-kept item that names a row its
 * tracker doesn't have. An item whose tracker isn't on the site yet is shown
 * without a link to it.
 */
export function watchView(cited, data, trackers, { today = null, dates = [], proposals = [], rows = new Map() } = {}) {
  const generated = isStamp(data?.generated) ? data.generated : null;
  const entries = new Map(generated ? (data.sources ?? []).map((s) => [s.key, s]) : []);
  const lines = [];
  const unread = [];
  for (const source of cited.sources) {
    const entry = entries.get(source.key);
    const state = stateOf(source, entry);
    // A document has changed since a tracker read it when its last change is dated after the day
    // the tracker's note gives. The same day doesn't count: the note doesn't say the time.
    const citedBy = source.cited_by
      .map((by) => ({ ...by, tracker: trackers.find((t) => t.slug === by.tracker) }))
      .filter((c) => c.tracker)
      .map(({ tracker, rows: names, read, read_from }) => ({
        slug: tracker.slug,
        title: trackerName(tracker).name,
        path: tracker.path,
        rows: names,
        read: isRealDay(read) ? read : null,
        readFrom: read_from === 'note' ? 'note' : 'last_checked',
        changedSince: Boolean(state && isRealDay(read) && isRealDay(entry.changed) && entry.changed > read),
      }));
    const base = {
      key: source.key,
      kind: source.kind,
      label: source.label,
      owner: source.kind === 'github' ? `${source.owner}/${source.repo}` : source.name,
      where: source.kind === 'github' ? source.path : 'Internet-Draft at the IETF',
      citedRevisions: source.cited_revisions ?? [],
      citedBy,
    };
    if (!state) unread.push({ ...base, links: linksOf(source) });
    else lines.push({ ...base, ...state, changed: entry.changed, ok: entry.ok === true, lastRead: entry.last_read, links: linksOf({ ...source, ...state }) });
  }
  lines.sort((a, b) => (a.changed < b.changed ? 1 : a.changed > b.changed ? -1 : a.key < b.key ? -1 : 1));

  // The papers on arXiv the trackers cite: the current version and its day, by the same rules.
  const paperEntries = new Map(generated && Array.isArray(data.papers) ? data.papers.map((p) => [p.key, p]) : []);
  const papers = [];
  const papersUnread = [];
  for (const paper of cited.papers ?? []) {
    const entry = paperEntries.get(paper.key);
    const read = entry && isStamp(entry.last_read) && Number.isInteger(entry.version) && entry.version >= 1 && entry.version <= 99 && isRealDay(entry.changed) && isRealDay(entry.first) && entry.first <= entry.changed;
    const citedBy = paper.cited_by
      .map((by) => ({ ...by, tracker: trackers.find((t) => t.slug === by.tracker) }))
      .filter((c) => c.tracker)
      .map(({ tracker, rows: names, read: readDay_, read_from }) => ({
        slug: tracker.slug,
        title: trackerName(tracker).name,
        path: tracker.path,
        rows: names,
        read: isRealDay(readDay_) ? readDay_ : null,
        readFrom: read_from === 'note' ? 'note' : 'last_checked',
        changedSince: Boolean(read && isRealDay(readDay_) && entry.changed > readDay_),
      }));
    const base = { key: paper.key, kind: 'arxiv', id: paper.id, label: paperTitle(paper.label), citedVersions: paper.cited_versions ?? [], citedBy };
    if (!read) papersUnread.push({ ...base, links: paperLinks(paper) });
    else papers.push({ ...base, version: entry.version, changed: entry.changed, first: entry.first, ok: entry.ok === true, lastRead: entry.last_read, links: paperLinks({ ...paper, version: entry.version }) });
  }
  papers.sort((a, b) => (a.changed < b.changed ? 1 : a.changed > b.changed ? -1 : a.key < b.key ? -1 : 1));
  const files = cited.sources.filter((s) => s.kind === 'github').length;
  // Per tracker: how many of the documents read here it cites, and which changed after it read them.
  const sinceRead = new Map();
  for (const line of [...lines, ...papers]) {
    for (const by of line.citedBy) {
      const t = sinceRead.get(by.slug) ?? { slug: by.slug, title: by.title, path: by.path, read: 0, changed: [] };
      t.read += 1;
      if (by.changedSince) t.changed.push({ key: line.key, label: line.label, changed: line.changed, readDay: by.read, readFrom: by.readFrom, rows: by.rows });
      sinceRead.set(by.slug, t);
    }
  }

  // The tracker and row a hand-kept item bears on, when that tracker is on the site.
  const problems = [];
  const bearsOn = (item, name) => {
    const tracker = trackers.find((t) => t.slug === item.tracker);
    if (!tracker) return [];
    const names = rows.get(item.tracker);
    const row = item.row && names ? names.find((n) => n === item.row || n.startsWith(`${item.row}. `)) : null;
    if (item.row && names && !row) problems.push(`${name}: the tracker "${item.tracker}" has no row "${item.row}"`);
    return [{ title: trackerName(tracker).name, path: tracker.path, rows: row ? [row] : [] }];
  };

  const day0 = isRealDay(today) ? today : (generated?.slice(0, 10) ?? null);
  const expiries = lines.filter((l) => l.kind === 'ietf' && l.expires && EXPIRY_STATES.includes(l.state)).map(expiryDate);
  const hand = dates.map((item) => handDate(item, bearsOn(item, `the date "${item.id}"`)));
  const dated = day0 ? datedView([...hand, ...expiries], day0) : { coming: [], passed: [] };

  const read = new Map(generated && Array.isArray(data.proposals) ? data.proposals.map((p) => [p.key, p]) : []);
  const watched = proposals.map((p) => ({
    key: p.key,
    url: proposalUrl(p),
    name: `${p.owner}/${p.repo}, ${p.kind === 'pull' ? 'pull request' : 'issue'} ${p.number}`,
    what: p.what,
    read: p.read,
    bearsOn: bearsOn(p, `the proposal ${p.key}`),
    ...(proposalStateOf(read.get(p.key)) ?? { state: null }),
  }));

  return {
    generated,
    lines,
    unread,
    files,
    drafts: cited.sources.length - files,
    outOfReach: cited.outOfReach,
    today: day0,
    strip: stripView({ generated, lines, coming: dated.coming, today: day0 }),
    dated,
    proposals: watched,
    papers,
    papersUnread,
    sinceRead: [...sinceRead.values()].sort((a, b) => (a.title < b.title ? -1 : 1)),
    problems,
  };
}

/** A paper's title from the tracker's note: the words in the first pair of quotation marks, or the whole note. */
export function paperTitle(label) {
  return String(label).match(/"([^"]{8,})"/)?.[1] ?? String(label);
}

/** The line a tracker's own page carries about its sources that are read daily, or '' when the watch page has no data. */
export function sinceReadLine(view, slug, url) {
  if (!view?.generated) return '';
  const t = (view.sinceRead ?? []).find((x) => x.slug === slug);
  if (!t || !t.read) return '';
  const n = t.changed.length;
  const of = `${t.read} of this page's sources ${t.read === 1 ? 'is a file, draft or paper' : 'are files, drafts or papers'} that code reads every day`;
  return n
    ? `<p class="label since-read">${of}. <a href="${url('/watch/')}#changed-since-read">${n} ${n === 1 ? 'has' : 'have'} changed since ${n === 1 ? 'it was' : 'they were'} read for this page</a>, as of ${day(view.generated.slice(0, 10))}. A changed document doesn't mean a quoted line changed.</p>`
    : `<p class="label since-read">${of}. <a href="${url('/watch/')}#changed-since-read">None has changed since it was read for this page</a>, as of ${day(view.generated.slice(0, 10))}.</p>`;
}

/** "rows A1, A2 and C3" when every row starts with a code, the rows' names otherwise. */
function rowsText(rows) {
  if (!rows.length) return '';
  const codes = rows.map((row) => row.match(/^([A-Z]\d{1,2})\.\s/)?.[1]);
  const names = codes.every(Boolean) ? codes : rows;
  return ` (${rows.length === 1 ? 'row' : 'rows'} ${names.join(codes.every(Boolean) ? ', ' : '; ')})`;
}

const trackerLinks = (page, list) => list.map((c) => `<a href="${page.url(c.path)}">${esc(c.title)}</a>${esc(rowsText(c.rows))}`).join(' · ');

const citedByLine = (page, item) => (item.citedBy.length ? `<span class="label">Cited by ${trackerLinks(page, item.citedBy)}</span>` : '');

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What a draft's line says about the revision the trackers cite. */
function citedRevisionNote(line) {
  if (!line.citedRevisions.length) return 'The trackers cite this draft without a revision number.';
  const old = line.citedRevisions.filter((r) => r !== line.revision);
  if (!old.length) return `The trackers cite revision ${line.revision}, which is the latest.`;
  return `The trackers cite revision ${old.join(' and ')}. The latest is ${line.revision}.`;
}

function lineHtml(page, line) {
  const failed = line.ok
    ? ''
    : `<span class="entry-note"><strong>${UNREAD_WORDS}.</strong> This is the state on ${day(line.lastRead)}, the last day it was read.</span>\n`;
  const what =
    line.kind === 'github'
      ? `${line.version ? `<span class="entry-note">The file's own version line: <q>${esc(line.version)}</q></span>\n` : ''}${
          line.title ? `<span class="entry-note">Commit title, in its author's words: <q>${esc(line.title)}</q></span>\n` : ''
        }`
      : `<span class="entry-note">Current revision ${esc(line.revision)}${line.state ? `, state <q>${esc(line.state)}</q>` : ''}. ${esc(citedRevisionNote(line))}</span>\n`;
  const change =
    line.kind === 'github'
      ? `<a href="${esc(line.links.change)}">commit ${line.commit.slice(0, 7)}</a>`
      : `<a href="${esc(line.links.change)}">revision ${esc(line.revision)}</a>`;
  return `<li class="watch-entry"><a href="${esc(line.links.document)}">${esc(line.label)}</a>
<span class="label">${esc(line.owner)} · ${esc(line.where)}</span>
${failed}${what}<span class="label">Last changed ${day(line.changed)} · ${change}${line.ok ? ` · read ${day(line.lastRead)}` : ''}</span>
${citedByLine(page, line)}</li>`;
}

const unreadHtml = (page, item) => `<li class="watch-unread"><a href="${esc(item.links.document)}">${esc(item.label)}</a>
<span class="label">${esc(item.owner)} · ${esc(item.where)}</span>
${citedByLine(page, item)}</li>`;

// ---------------------------------------------------------------- changed since read

function sinceReadHtml(page, view) {
  const lineOf = new Map([...view.lines, ...(view.papers ?? [])].map((l) => [l.key, l]));
  const flagged = (view.sinceRead ?? []).flatMap((t) => t.changed.map((c) => ({ ...c, tracker: t })));
  const watched = (view.sinceRead ?? []).reduce((sum, t) => sum + t.read, 0);
  const rule = `A document is listed here when its last change is dated after the day a tracker's note says it was read. A change on the same day isn't counted, because the note doesn't give the time. A changed document doesn't mean a quoted line changed: it means the row is due a second reading.`;
  if (!flagged.length) {
    return `<h2 id="changed-since-read">Changed since a tracker read it</h2>
<p>None. The trackers cite the documents and papers below ${watched} times, and each was last changed on or before the day it was read.</p>
<p class="label">${rule}</p>`;
  }
  flagged.sort((a, b) => (a.changed < b.changed ? 1 : a.changed > b.changed ? -1 : a.tracker.title < b.tracker.title ? -1 : 1));
  const items = flagged
    .map((c) => {
      const line = lineOf.get(c.key);
      const change =
        line.kind === 'github'
          ? `<a href="${esc(line.links.change)}">commit ${line.commit.slice(0, 7)}</a>`
          : line.kind === 'arxiv'
            ? `<a href="${esc(line.links.change)}">version ${line.version}</a>`
            : `<a href="${esc(line.links.change)}">revision ${esc(line.revision)}</a>`;
      const rows = esc(rowsText(c.rows));
      return `<li class="since-read-entry"><a href="${esc(line.links.document)}">${esc(c.label)}</a>
<span class="label">Last changed ${day(c.changed)} · ${change}</span>
<span class="label"><a href="${page.url(c.tracker.path)}">${esc(c.tracker.title)}</a>${rows} ${c.readFrom === 'note' ? 'read it on' : 'was last checked on'} ${day(c.readDay)}</span></li>`;
    })
    .join('\n');
  return `<h2 id="changed-since-read">Changed since a tracker read it</h2>
<p>${plural(flagged.length, 'citation')} out of ${watched}: the document changed after the tracker read it.</p>
<ul class="entries since-read-list">
${items}
</ul>
<p class="label">${rule}</p>`;
}

// ---------------------------------------------------------------- this week

const range = (from, to) => `${day(from)} to ${day(to)}`;

function stripHtml(strip) {
  const open = '<section class="watch-strip" aria-labelledby="this-week">\n<h2 id="this-week">This week</h2>';
  if (strip.state === 'none') return `${open}\n<p class="strip-none">There is no reading yet, so there are no numbers for this week.</p>\n</section>`;
  if (strip.state === 'stale') {
    const why =
      strip.age < 0
        ? `The last reading is dated ${day(strip.read)}, after the day this page was built (${day(strip.today)})`
        : `The last reading is from ${day(strip.read)}, ${plural(strip.age, 'day')} before this page was built (${day(strip.today)})`;
    return `${open}\n<p class="strip-none">${why}. That is too old to count a week from, so no numbers are shown.</p>\n</section>`;
  }
  const { changed, revisions, soon, week } = strip;
  const item = (count, what, words) => `<p class="strip-item"><span class="strip-number">${count}</span> <span class="strip-what">${what}</span> <span class="label">${words}</span></p>`;
  return `${open}
<div class="strip">
${item(changed.count, changed.count === 1 ? 'document changed' : 'documents changed', `Of ${plural(changed.of, 'file and draft', 'files and drafts')} read. Last change from ${range(week.from, week.to)}: the 7 days up to the last reading.`)}
${item(
  revisions.count,
  revisions.count === 1 ? 'new draft revision' : 'new draft revisions',
  revisions.of
    ? `Of ${plural(revisions.of, 'IETF draft')} read. New revision from ${range(week.from, week.to)}. Each one is also counted in the first number.`
    : `No IETF draft has been read yet. The same 7 days, ${range(week.from, week.to)}.`,
)}
${item(soon.count, soon.count === 1 ? 'date coming' : 'dates coming', `From ${range(soon.from, soon.to)}: the 30 days after this page was built.`)}
</div>
</section>`;
}

// ---------------------------------------------------------------- dates that are coming

/** "in 19 days as of Dec 26, 2026": a count that stays true after the day of the build. */
function countWords(date, today) {
  const n = daysBetween(today, date);
  const words = n === 0 ? 'today' : n > 0 ? `in ${plural(n, 'day')}` : `${plural(-n, 'day')} ago`;
  return `${words} as of ${day(today)}`;
}

const TL = { width: 1200, left: 10, right: 1190, char: 8.45, lane: 24, gap: 14 };

/**
 * Where each date sits on the timeline, in the drawing's own units (1200 wide):
 * `x` by its day, `lane` by its neighbours. Worked from the right: a label
 * takes the lowest lane, and moves one above any label to its right that it
 * would run into. A label that would pass the right edge is moved left to end
 * there.
 */
export function timelineOf(items, today) {
  const to = addDays(today, TIMELINE_DAYS);
  const xOf = (iso) => TL.left + (daysBetween(today, iso) / TIMELINE_DAYS) * (TL.right - TL.left);
  const marks = items
    .filter((item) => item.at >= today && item.at <= to)
    .map((item) => {
      const when = item.days.filter((d) => d >= today).map(shortDay).join(' or ');
      const width = (when.length + 1 + item.short.length) * TL.char;
      const x = xOf(item.at);
      const start = Math.max(TL.left, Math.min(x + 8, TL.width - 4 - width));
      return { id: item.id, x, start, end: start + width, when, short: item.short, lane: 0 };
    });
  for (let i = marks.length - 1; i >= 0; i -= 1) {
    const over = marks.slice(i + 1).filter((m) => m.start < marks[i].end + TL.gap && marks[i].start < m.end + TL.gap);
    marks[i].lane = over.length ? Math.max(...over.map((m) => m.lane)) + 1 : 0;
  }
  // The first day of each month inside the window, for the axis.
  const months = [];
  for (let d = addDays(today, 1); d <= to; d = addDays(d, 1)) {
    if (d.endsWith('-01')) months.push({ x: xOf(d), label: d.slice(5, 7) === '01' ? `${MONTHS[0]} ${d.slice(0, 4)}` : MONTHS[Number(d.slice(5, 7)) - 1] });
  }
  return { from: today, to, marks, months, lanes: marks.length ? Math.max(...marks.map((m) => m.lane)) + 1 : 0 };
}

/**
 * The timeline as an inline drawing: an axis from the day of the build to 90
 * days later, the build day marked, one tick and a short label per date. It is
 * one picture to a screen reader, with a sentence that says what it shows; the
 * list under it carries every date as text. Colours and fonts are attributes,
 * so it also draws with the stylesheet off.
 */
function timelineSvg(items, today) {
  const { from, to, marks, months, lanes } = timelineOf(items, today);
  const axis = 12 + lanes * TL.lane + 6;
  const height = axis + 50;
  const n = (value) => Number(value.toFixed(1));
  const INK = '#1d1b18';
  const GRAY = '#55524d';
  const stems = marks.map((m) => `<line x1="${n(m.x)}" y1="${axis}" x2="${n(m.x)}" y2="${axis - 10 - m.lane * TL.lane}" stroke="${INK}" stroke-width="1"/><circle cx="${n(m.x)}" cy="${axis}" r="4" fill="${INK}"/>`);
  // Each label has a border in the page's colour, so a tick behind it doesn't run through the words.
  const labels = marks.map(
    (m) =>
      `<text data-for="date-${esc(m.id)}" x="${n(m.start)}" y="${axis - 12 - m.lane * TL.lane}" fill="${GRAY}" stroke="#f2f2f2" stroke-width="5" paint-order="stroke"><tspan fill="${INK}">${esc(m.when)}</tspan> ${esc(m.short)}</text>`,
  );
  const monthMarks = months.map((m) => `<line x1="${n(m.x)}" y1="${axis}" x2="${n(m.x)}" y2="${axis + 7}" stroke="${GRAY}" stroke-width="1"/><text x="${n(m.x + 5)}" y="${axis + 19}" fill="${GRAY}">${m.label}</text>`);
  return `<svg class="timeline" viewBox="0 0 ${TL.width} ${height}" role="img" aria-labelledby="timeline-title" font-family="IBM Plex Mono, ui-monospace, Menlo, Consolas, monospace" font-size="14">
<title id="timeline-title">Timeline from ${dayText(from)}, the day this page was built, to ${dayText(to)}, 90 days later, with ${plural(marks.length, 'date')}. The list below gives each one.</title>
<line x1="${TL.left}" y1="${axis}" x2="${TL.right}" y2="${axis}" stroke="${INK}" stroke-width="1"/>
${monthMarks.join('\n')}
${stems.join('\n')}
${labels.join('\n')}
<line x1="${TL.left}" y1="${axis - 9}" x2="${TL.left}" y2="${axis + 9}" stroke="${INK}" stroke-width="4"/>
<line x1="${TL.right}" y1="${axis}" x2="${TL.right}" y2="${axis + 7}" stroke="${GRAY}" stroke-width="1"/>
<text x="${TL.left - 2}" y="${axis + 41}" fill="${INK}">${dayText(from)}: page built</text>
<text x="${TL.right}" y="${axis + 41}" fill="${GRAY}" text-anchor="end">${dayText(to)}: 90 days later</text>
</svg>`;
}

/** One dated item: the date first, then the count of days, what happens, who it concerns and each source. */
function dateHtml(page, item, today, kind) {
  const when = item.days.map((d) => day(d)).join(' or ');
  const count = item.days.map((d) => countWords(d, today)).join(' or ');
  const sources = item.sources
    .map((s) => `<span class="label">Source${item.differ ? ` for ${dayText(s.date)}` : ''}: <a href="${esc(s.url)}">${esc(s.label)}</a>, read ${day(s.read)}</span>`)
    .join('\n');
  const kept = item.hand ? 'Kept by hand' : 'Read by code from the IETF Datatracker';
  const failed = item.ok ? '' : `<span class="entry-note"><strong>${UNREAD_WORDS}.</strong> This is the date as it was last read.</span>\n`;
  return `<li class="${kind}" id="date-${esc(item.id)}"><span class="date-day">${when}</span> <span class="label">${count}</span>
${item.differ ? '<span class="entry-note">The sources give different dates for this. Both are shown.</span>\n' : ''}<span class="entry-note">${esc(item.what)}</span>
${failed}<span class="label">Concerns: ${esc(item.who)}</span>
${sources}
<span class="label">${kept}${item.bearsOn.length ? ` · ${item.hand ? 'bears on' : 'cited by'} ${trackerLinks(page, item.bearsOn)}` : ''}</span></li>`;
}

function datesHtml(page, { coming, passed }, today) {
  const head = `<h2 id="dates">Dates that are coming</h2>`;
  if (!today || (!coming.length && !passed.length)) return `${head}\n<p>No date is listed right now.</p>`;
  const onTimeline = coming.filter((item) => item.onTimeline);
  const later = coming.length - onTimeline.length;
  const intro = `<p>${plural(coming.length, 'date')} ahead, soonest first${
    later ? `; ${later === 1 ? 'one is' : `${later} are`} more than 90 days away and ${later === 1 ? 'is' : 'are'} in the list only` : ''
  }. Days are counted from ${day(today)}, the day this page was built, in UTC.</p>`;
  const list = coming.length
    ? `${onTimeline.length ? `${timelineSvg(onTimeline, today)}\n` : ''}<ol class="entries dates">
<li class="watch-today"><span class="label">${day(today)}: this page was built. Days are counted from here.</span></li>
${coming.map((item) => dateHtml(page, item, today, 'watch-date')).join('\n')}
</ol>`
    : `<p>No date is ahead. Days are counted from ${day(today)}, the day this page was built, in UTC.</p>`;
  const gone = passed.length
    ? `\n<h3 id="dates-passed">Passed in the last 30 days</h3>
<ul class="entries dates-passed">
${passed.map((item) => dateHtml(page, item, today, 'watch-passed')).join('\n')}
</ul>`
    : '';
  return `${head}\n${coming.length ? `${intro}\n` : ''}${list}${gone}`;
}

// ---------------------------------------------------------------- open proposals

const STATE_WORDS = { open: 'Open', merged: 'Merged', closed: 'Closed without a merge' };

function proposalHtml(page, p) {
  const state = p.state
    ? `<span class="proposal-state">${STATE_WORDS[p.state]}</span> <span class="label">Last activity ${day(p.updated)}${p.ok ? ` · read ${day(p.lastRead)}` : ''}</span>`
    : '<span class="label">Its state has not been read yet.</span>';
  const failed = p.state && !p.ok ? `<span class="entry-note"><strong>${UNREAD_WORDS}.</strong> This is the state on ${day(p.lastRead)}, the last day it was read.</span>\n` : '';
  const title = p.state && p.title ? `<span class="entry-note">Its title, in its author's words: <q>${esc(p.title)}</q></span>\n` : '';
  return `<li class="watch-proposal"><a href="${esc(p.url)}">${esc(p.name)}</a>
${state}
${failed}<span class="entry-note">${esc(p.what)}</span>
${title}<span class="label">The sentence is kept by hand, from the proposal as read on ${day(p.read)}${p.bearsOn.length ? ` · bears on ${trackerLinks(page, p.bearsOn)}` : ''}</span></li>`;
}

function proposalsHtml(page, proposals) {
  const head = '<h2 id="open-proposals">Open proposals to watch</h2>';
  if (!proposals.length) return `${head}\n<p>No proposal is on the list right now.</p>`;
  return `${head}
<p>Pull requests and issues that would change a row in one of my trackers if they were accepted. The list is short and kept by hand. Code reads each one's state, title and last activity from GitHub. An item stays here after it is merged or closed, until the tracker is updated.</p>
<ul class="entries proposals">
${proposals.map((p) => proposalHtml(page, p)).join('\n')}
</ul>`;
}

// ---------------------------------------------------------------- papers

function paperHtml(page, paper) {
  const older = paper.citedVersions.filter((v) => v < paper.version);
  const behind = older.length
    ? `<span class="entry-note">${paper.citedVersions.length === older.length ? 'A tracker note' : 'One tracker note'} still names version ${older.join(' and ')}.</span>\n`
    : '';
  const failed = paper.ok ? '' : `<span class="entry-note"><strong>${UNREAD_WORDS}.</strong> This is the version on ${day(paper.lastRead)}, the last day it was read.</span>\n`;
  return `<li class="watch-paper"><a href="${esc(paper.links.document)}">${esc(paper.label)}</a>
<span class="label">arXiv:${esc(paper.id)} · <a href="${esc(paper.links.change)}">version ${paper.version}</a>, dated ${day(paper.changed)}${paper.version > 1 ? ` · first posted ${day(paper.first)}` : ''}</span>
${behind}${failed}${citedByLine(page, paper)}</li>`;
}

function papersHtml(page, view) {
  const papers = view.papers ?? [];
  const unread = view.papersUnread ?? [];
  if (!papers.length && !unread.length) return '';
  const revised = papers.filter((p) => p.version > 1).length;
  return `<h2 id="research">Research the trackers cite</h2>
<p>${plural(papers.length + unread.length, 'paper')} on arXiv that my trackers cite, with each one's current version and the day it is dated. ${revised ? `${plural(revised, 'paper')} ${revised === 1 ? 'has' : 'have'} been revised since first posted.` : 'None has been revised since it was first posted.'} Sorted by the date of the current version, newest first. A new version can change a number a tracker quotes, so a paper revised after a tracker read it is listed under <a href="#changed-since-read">Changed since a tracker read it</a>.</p>
${papers.length ? `<ol class="entries papers">\n${papers.map((p) => paperHtml(page, p)).join('\n')}\n</ol>` : ''}${
    unread.length
      ? `\n<p>${unread.length === 1 ? 'This paper has' : 'These papers have'} not been read by this page's code yet, so there is no version to show.</p>
<ul class="entries">\n${unread.map((u) => `<li class="watch-paper-unread"><a href="${esc(u.links.document)}">${esc(u.label)}</a>\n<span class="label">arXiv:${esc(u.id)}</span>\n${citedByLine(page, u)}</li>`).join('\n')}\n</ul>`
      : ''
  }`;
}

// ---------------------------------------------------------------- my own trackers and tests

/**
 * What the site itself says about Andrii's own work, for the watch page: each
 * tracker with its rows, the day of its last check and how many of its sources
 * are read here; and the attack catalog with its count and its newest entry.
 * Everything comes from the site's own pages, so it is only as current as they are.
 */
export function ownView(view, trackers, rows, catalog) {
  const since = new Map((view.sinceRead ?? []).map((t) => [t.slug, t]));
  const attacks = catalog?.attacks ?? [];
  const newest = [...attacks].sort((a, b) => (a.published < b.published ? 1 : a.published > b.published ? -1 : 0))[0] ?? null;
  return {
    trackers: [...trackers]
      .sort((a, b) => (a.last_checked < b.last_checked ? 1 : a.last_checked > b.last_checked ? -1 : a.slug < b.slug ? -1 : 1))
      .map((t) => ({
        slug: t.slug,
        title: trackerName(t).name,
        path: t.path,
        rows: rows.get(t.slug)?.length ?? 0,
        lastChecked: t.last_checked,
        readHere: since.get(t.slug)?.read ?? 0,
        changedSince: since.get(t.slug)?.changed.length ?? 0,
      })),
    attacks: {
      count: attacks.length,
      fixed: attacks.filter((a) => a.html?.before && a.html?.after).length,
      open: attacks.filter((a) => a.html?.open).length,
      newest: newest ? { id: newest.id, title: newest.title, published: newest.published } : null,
    },
  };
}

function ownHtml(page, view) {
  const own = view.own;
  if (!own || !view.today) return '';
  const ago = (date) => {
    const n = daysBetween(date, view.today);
    return n === 0 ? 'the day this page was built' : `${plural(n, 'day')} before this page was built`;
  };
  const trackers = own.trackers
    .map((t) => {
      const read = t.readHere
        ? ` · ${t.readHere} of its sources read here every day, ${t.changedSince ? `<a href="#changed-since-read">${t.changedSince} changed since</a>` : 'none changed since'}`
        : ' · none of its sources is read here';
      return `<li class="watch-own"><a href="${page.url(t.path)}">${esc(t.title)}</a>
<span class="label">${plural(t.rows, 'row')} · last checked ${day(t.lastChecked)}, ${ago(t.lastChecked)}${read}</span></li>`;
    })
    .join('\n');
  const a = own.attacks;
  const attacks = a.count
    ? `<p>The <a href="${page.url('/attacks/')}">attack catalog</a> has ${plural(a.count, 'published attack')} on my own payout prototype, a personal project on a test network. ${a.fixed} of them describe what happened before and after a fix, and ${a.open} say what is still open. The newest is <a href="${page.url('/attacks/')}#${esc(a.newest.id)}">${esc(a.newest.title)}</a>, published ${day(a.newest.published)}. Only attacks I have written up are counted.</p>`
    : '';
  return `<h2 id="my-own-work">My own trackers and tests</h2>
<p>The state of what I keep myself, from this site's own pages, as of ${day(view.today)}. Each tracker is re-checked against its sources by hand, monthly.</p>
<ul class="entries own-trackers">
${trackers}
</ul>
${attacks}`;
}

// ---------------------------------------------------------------- the page

export function watchPage(site, page, { view }) {
  const { generated, lines, unread, files, drafts, outOfReach } = view;
  const scope = `${plural(files, 'file')} in public GitHub repositories and ${plural(drafts, 'IETF draft')}`;
  const about = `<h2 id="how-this-page-is-made">How this page is made</h2>
<p>Code produces this page from public sources: GitHub's record of commits, pull requests and issues, the IETF Datatracker, and arXiv's public record of each paper's versions. I don't review it line by line. A commit title is a quotation: it is the author's own words, cut at 100 characters and not edited. The title of a pull request or an issue is quoted the same way. A version line is quoted from the file itself, and a file without one shows none. For a paper, only the version number and its dates are read; its title is the one my tracker's note gives. Dates are in UTC.</p>
<p>"Changed since a tracker read it" compares two dates that are both on this site: the day a tracker's note says a document was read, and the day of that document's last change. Where a note gives no day, the tracker's last-checked date stands in, and the line says so.</p>
<p>Two short lists are kept by hand: the dates that are coming, and the proposals. Each item names its source and the day that source was read. A draft's expiry date is not on those lists: code reads it from the Datatracker. Every count of days was worked out on the day this page was built and says which day that was, so it stays true on later days.</p>
<p>The trackers also cite ${plural(outOfReach, 'other source')} that this page doesn't read, such as developer pages, bank documents and company pages. I re-read those by hand each month.</p>
<p>This page describes what public sources show. It isn't legal or security advice.</p>`;
  const dates = datesHtml(page, view.dated ?? { coming: [], passed: [] }, view.today);
  const proposals = proposalsHtml(page, view.proposals ?? []);
  const strip = stripHtml(view.strip ?? { state: 'none' });

  if (!generated) {
    return `<div class="watch">
<h1>${esc(WATCH_TITLE)}</h1>
<p class="label">${NO_DATA_WORDS}</p>
<p>This page will show the last change to each specification document that my <a href="${page.url('/trackers/')}">trackers</a> cite: ${scope}. The first reading hasn't been published yet.</p>
${strip}
${dates}
${proposals}
${about}
</div>`;
  }

  const failed = lines.filter((l) => !l.ok).length;
  const use = `<h2 id="use-this-data">Use this data</h2>
<p>Everything on this page comes as data too: <a href="${page.url(WATCH_JSON)}" download>the whole page (JSON)</a> and <a href="${page.url(WATCH_CSV)}" download>the documents (CSV)</a>. The <a href="${page.url(WATCH_FEED)}">Atom feed</a> gets a new entry when a document changes or a proposal's state does.</p>
<p class="label">How to cite this page: ${esc(watchCitation(site, view))}</p>
<p class="label">License: the data file and the CSV are under <a href="${WATCH_LICENSE.url}">${WATCH_LICENSE.name}</a>. ${esc(QUOTED_WORDS)} Reuse them with the citation above.</p>`;
  return `<div class="watch">
<h1>${esc(WATCH_TITLE)}</h1>
<p class="label">Data generated ${stamp(generated)} · ${plural(lines.length, 'document')}${(view.papers ?? []).length ? ` · ${plural(view.papers.length, 'paper')}` : ''}</p>
<p class="label"><a href="${page.url(WATCH_FEED)}">Follow the changes (Atom feed)</a></p>
<p>What changed in the documents that agent payments rest on, the dates that are coming, and the open proposals I watch. Made by code from public sources: <a href="#how-this-page-is-made">how this page is made</a>.</p>
${strip}
${sinceReadHtml(page, view)}
${dates}
${proposals}
<h2 id="specification-changes">Specification changes</h2>
<p>The last change to each specification document that my <a href="${page.url('/trackers/')}">trackers</a> cite: ${scope}. Sorted by the date of the last change, newest first. The order is by date only: nothing here is rated or ranked.${
    failed ? ` ${plural(failed, 'document')} could not be read in the last run and ${failed === 1 ? 'shows' : 'show'} the last state that was read.` : ''
  }</p>
${lines.length ? `<ol class="entries">\n${lines.map((l) => lineHtml(page, l)).join('\n')}\n</ol>` : '<p>No document has been read yet.</p>'}${
    unread.length
      ? `\n<h2 id="not-read-yet">Not read yet</h2>
<p>${unread.length === 1 ? 'This document is cited by a tracker but has' : 'These documents are cited by the trackers but have'} not been read by this page's code yet, so there is no date to show.</p>
<ul class="entries">\n${unread.map((u) => unreadHtml(page, u)).join('\n')}\n</ul>`
      : ''
  }
${papersHtml(page, view)}
${ownHtml(page, view)}
${use}
${about}
</div>`;
}
