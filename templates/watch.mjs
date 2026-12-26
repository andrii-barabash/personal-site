import { esc, trackerName } from './util.mjs';
import { linksOf } from '../scripts/watch.mjs';

// /watch/, "Agent payments: what changed": the last change to each specification
// document the trackers cite, read by code (scripts/watch.mjs) into
// data/watch.json. The page has no script: the build renders the data file as
// it stands. See "Watch page" in the README.

export const WATCH_TITLE = 'Agent payments: what changed';
/** The words a source that couldn't be read carries, checked by `npm run check`. */
export const UNREAD_WORDS = 'Could not be read today';
export const NO_DATA_WORDS = 'No data yet';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isStamp = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) && !Number.isNaN(Date.parse(value));

/** "2026-12-26" -> "Dec 26, 2026" */
const dayText = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
const day = (iso) => `<time datetime="${iso.slice(0, 10)}">${dayText(iso.slice(0, 10))}</time>`;
/** "2026-12-26T21:08:02Z" -> "Dec 26, 2026 at 21:08 UTC" */
const stamp = (iso) => `<time datetime="${iso}">${dayText(iso.slice(0, 10))} at ${iso.slice(11, 16)} UTC</time>`;

/** The state the data file holds for a source, or null when it holds none or the entry isn't in the expected form. */
function stateOf(source, entry) {
  if (!entry || entry.kind !== source.kind || !isStamp(entry.last_read) || !isDay(entry.changed)) return null;
  if (source.kind === 'github') {
    if (!/^[0-9a-f]{40}$/.test(entry.commit ?? '')) return null;
    return { commit: entry.commit, title: typeof entry.title === 'string' ? entry.title : '', version: typeof entry.version === 'string' ? entry.version : null };
  }
  if (!/^\d{2}$/.test(entry.revision ?? '')) return null;
  return { revision: entry.revision, state: typeof entry.state === 'string' ? entry.state : null };
}

/**
 * What the page shows, from three inputs: `cited`, the files and drafts the
 * trackers cite today (`collectWatchSources`); `data`, the data file, or null
 * when there is none; and `trackers`, the trackers on the site. A document's
 * label, its links and the trackers that cite it always come from the trackers
 * as they are now; only what was read (commit, title, version, revision,
 * dates) comes from the data file. A document the data file has no state for
 * is listed apart, as not read yet. Newest change first.
 */
export function watchView(cited, data, trackers) {
  const generated = isStamp(data?.generated) ? data.generated : null;
  const entries = new Map(generated ? (data.sources ?? []).map((s) => [s.key, s]) : []);
  const lines = [];
  const unread = [];
  for (const source of cited.sources) {
    const entry = entries.get(source.key);
    const state = stateOf(source, entry);
    const citedBy = source.cited_by
      .map(({ tracker, rows }) => ({ tracker: trackers.find((t) => t.slug === tracker), rows }))
      .filter((c) => c.tracker)
      .map(({ tracker, rows }) => ({ title: trackerName(tracker).name, path: tracker.path, rows }));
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
  const files = cited.sources.filter((s) => s.kind === 'github').length;
  return { generated, lines, unread, files, drafts: cited.sources.length - files, outOfReach: cited.outOfReach };
}

/** "rows A1, A2 and C3" when every row starts with a code, the rows' names otherwise. */
function rowsText(rows) {
  if (!rows.length) return '';
  const codes = rows.map((row) => row.match(/^([A-Z]\d{1,2})\.\s/)?.[1]);
  const names = codes.every(Boolean) ? codes : rows;
  return ` (${rows.length === 1 ? 'row' : 'rows'} ${names.join(codes.every(Boolean) ? ', ' : '; ')})`;
}

const citedByLine = (page, item) =>
  item.citedBy.length
    ? `<span class="label">Cited by ${item.citedBy.map((c) => `<a href="${page.url(c.path)}">${esc(c.title)}</a>${esc(rowsText(c.rows))}`).join(' · ')}</span>`
    : '';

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

export function watchPage(site, page, { view }) {
  const { generated, lines, unread, files, drafts, outOfReach } = view;
  const scope = `${plural(files, 'file')} in public GitHub repositories and ${plural(drafts, 'IETF draft')}`;
  const about = `<p>Code produces this page from public sources: GitHub's record of commits and the IETF Datatracker. I don't review it line by line. A commit title is a quotation: it is the author's own words, cut at 100 characters and not edited. A version line is quoted from the file itself, and a file without one shows none. Dates are in UTC.</p>
<p>The trackers also cite ${plural(outOfReach, 'other source')} that this page doesn't read, such as developer pages, bank documents and company pages. I re-read those by hand each month.</p>
<p>This page describes what public sources show. It isn't legal or security advice.</p>`;

  if (!generated) {
    return `<h1>${esc(WATCH_TITLE)}</h1>
<p class="label">${NO_DATA_WORDS}</p>
<p>This page will show the last change to each specification document that my <a href="${page.url('/trackers/')}">trackers</a> cite: ${scope}. The first reading hasn't been published yet.</p>
${about}`;
  }

  const failed = lines.filter((l) => !l.ok).length;
  return `<h1>${esc(WATCH_TITLE)}</h1>
<p class="label">Data generated ${stamp(generated)} · ${plural(lines.length, 'document')}</p>
<p>The last change to each specification document that my <a href="${page.url('/trackers/')}">trackers</a> cite: ${scope}.</p>
${about}
<h2 id="specification-changes">Specification changes</h2>
<p>Sorted by the date of the last change, newest first. The order is by date only: nothing here is rated or ranked.${
    failed ? ` ${plural(failed, 'document')} could not be read in the last run and ${failed === 1 ? 'shows' : 'show'} the last state that was read.` : ''
  }</p>
${lines.length ? `<ol class="entries">\n${lines.map((l) => lineHtml(page, l)).join('\n')}\n</ol>` : '<p>No document has been read yet.</p>'}${
    unread.length
      ? `\n<h2 id="not-read-yet">Not read yet</h2>
<p>${unread.length === 1 ? 'This document is cited by a tracker but has' : 'These documents are cited by the trackers but have'} not been read by this page's code yet, so there is no date to show.</p>
<ul class="entries">\n${unread.map((u) => unreadHtml(page, u)).join('\n')}\n</ul>`
      : ''
  }`;
}
