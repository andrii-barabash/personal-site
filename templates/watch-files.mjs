import { esc } from './util.mjs';
import { QUOTED_WORDS, WATCH_FEED, WATCH_LICENSE, WATCH_TITLE, watchCitation } from './watch.mjs';

// The watch page's three files for readers who don't visit it: an Atom feed
// (/watch/feed.xml), the page's data as JSON (/watch/watch.json) and the list
// of documents as CSV (/watch/watch.csv). All three are made from the same
// view the page is made from (`watchView`), so they can't say anything the
// page doesn't. They exist only once the page has data. Every link in them is
// absolute: they are read away from the site.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayText = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}, ${iso.slice(0, 4)}`;
const STATE_WORDS = { open: 'Open', merged: 'Merged', closed: 'Closed without a merge' };

/** "rows A1 and A2" as the page says it, for one tracker. */
function rowCodes(rows) {
  const codes = rows.map((row) => row.match(/^([A-Z]\d{1,2})\.\s/)?.[1]);
  return codes.every(Boolean) ? codes : rows;
}

// ---------------------------------------------------------------- the feed

/**
 * One entry per document, for its last change, and one per proposal whose
 * state has been read. An entry's id carries the commit, the revision or the
 * state, so a feed reader shows a new entry when one of them changes and
 * nothing when it doesn't. Dates have no time of day, so each is midnight UTC.
 */
export function watchFeed(site, view) {
  const url = (path) => site.url + path;
  const page = url('/watch/');
  const stamp = (date) => `${date}T00:00:00Z`;
  const citedBy = (list) =>
    list.length
      ? `<p>Cited by ${list
          .map((c) => `<a href="${esc(url(c.path))}">${esc(c.title)}</a>${c.rows.length ? esc(` (${c.rows.length === 1 ? 'row' : 'rows'} ${rowCodes(c.rows).join(', ')})`) : ''}`)
          .join(' · ')}</p>`
      : '';

  const documents = view.lines.map((line) => {
    const file = line.kind === 'github';
    const mark = file ? line.commit : line.revision;
    const html = `<p><a href="${esc(line.links.document)}">${esc(line.label)}</a> (${esc(line.owner)}, ${esc(line.where)}) last changed on ${dayText(line.changed)}: <a href="${esc(line.links.change)}">${
      file ? `commit ${line.commit.slice(0, 7)}` : `revision ${esc(line.revision)}`
    }</a>.</p>${
      file
        ? `${line.title ? `\n<p>Commit title, in its author's words: <q>${esc(line.title)}</q></p>` : ''}${line.version ? `\n<p>The file's own version line: <q>${esc(line.version)}</q></p>` : ''}`
        : line.state
          ? `\n<p>State at the IETF: <q>${esc(line.state)}</q></p>`
          : ''
    }${line.ok ? '' : `\n<p>This document could not be read in the last run. This is the state on ${dayText(line.lastRead)}, the last day it was read.</p>`}
${citedBy(line.citedBy)}${line.citedBy
      .filter((c) => c.changedSince)
      .map((c) => `\n<p>This change is dated after <a href="${esc(url(c.path))}">${esc(c.title)}</a> read the document on ${dayText(c.read)}, so its ${c.rows.length === 1 ? 'row is' : 'rows are'} due a second reading. A changed file doesn't mean a quoted line changed.</p>`)
      .join('')}
<p>Read by code from public sources, not reviewed line by line: <a href="${esc(page)}#how-this-page-is-made">how this is made</a>.</p>`;
    return {
      date: line.changed,
      xml: `<entry>
<title>${esc(`${line.label}: ${file ? 'changed' : `revision ${line.revision},`} ${dayText(line.changed)}`)}</title>
<link rel="alternate" type="text/html" href="${esc(line.links.change)}"/>
<id>${esc(`${page}#${encodeURIComponent(line.key)}@${mark}`)}</id>
<published>${stamp(line.changed)}</published>
<updated>${stamp(line.changed)}</updated>
<category term="${file ? 'Specification file' : 'IETF draft'}"/>
<content type="html">${esc(html)}</content>
</entry>`,
    };
  });

  const proposals = view.proposals
    .filter((p) => p.state)
    .map((p) => {
      const html = `<p><a href="${esc(p.url)}">${esc(p.name)}</a> is ${STATE_WORDS[p.state].toLowerCase()}. Last activity on ${dayText(p.updated)}.</p>${
        p.title ? `\n<p>Its title, in its author's words: <q>${esc(p.title)}</q></p>` : ''
      }
<p>${esc(p.what)} (This sentence is kept by hand, from the proposal as read on ${dayText(p.read)}.)</p>
${citedBy(p.bearsOn).replace('<p>Cited by ', '<p>Bears on ')}`;
      return {
        date: p.updated,
        xml: `<entry>
<title>${esc(`${p.name}: ${STATE_WORDS[p.state].toLowerCase()}, last activity ${dayText(p.updated)}`)}</title>
<link rel="alternate" type="text/html" href="${esc(p.url)}"/>
<id>${esc(`${page}#${encodeURIComponent(p.key)}@${p.state}`)}</id>
<published>${stamp(p.updated)}</published>
<updated>${stamp(p.updated)}</updated>
<category term="Proposal"/>
<content type="html">${esc(html)}</content>
</entry>`,
      };
    });

  const papers = (view.papers ?? []).map((paper) => {
    const html = `<p><a href="${esc(paper.links.document)}">${esc(paper.label)}</a> (arXiv:${esc(paper.id)}) is at <a href="${esc(paper.links.change)}">version ${paper.version}</a>, dated ${dayText(paper.changed)}${paper.version > 1 ? `. It was first posted on ${dayText(paper.first)}` : ''}.</p>${paper.ok ? '' : `\n<p>This paper could not be read in the last run. This is the version on ${dayText(paper.lastRead)}, the last day it was read.</p>`}
${citedBy(paper.citedBy)}${paper.citedBy
      .filter((c) => c.changedSince)
      .map((c) => `\n<p>This version is dated after <a href="${esc(url(c.path))}">${esc(c.title)}</a> read the paper on ${dayText(c.read)}, so its ${c.rows.length === 1 ? 'row is' : 'rows are'} due a second reading. A new version doesn't mean a quoted line changed.</p>`)
      .join('')}
<p>Read by code from public sources, not reviewed line by line: <a href="${esc(page)}#how-this-page-is-made">how this is made</a>.</p>`;
    return {
      date: paper.changed,
      xml: `<entry>
<title>${esc(`${paper.label}: version ${paper.version}, ${dayText(paper.changed)}`)}</title>
<link rel="alternate" type="text/html" href="${esc(paper.links.change)}"/>
<id>${esc(`${page}#${encodeURIComponent(paper.key)}@v${paper.version}`)}</id>
<published>${stamp(paper.changed)}</published>
<updated>${stamp(paper.changed)}</updated>
<category term="Paper on arXiv"/>
<content type="html">${esc(html)}</content>
</entry>`,
    };
  });

  // Newest first; the order within a day is the page's own.
  const entries = [...documents, ...proposals, ...papers].map((e, i) => ({ ...e, i })).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.i - b.i));

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
<title>${esc(`${WATCH_TITLE} | ${site.name}`)}</title>
<subtitle>${esc(site.pages.watch.description)}</subtitle>
<link rel="self" type="application/atom+xml" href="${esc(url(WATCH_FEED))}"/>
<link rel="alternate" type="text/html" href="${esc(page)}"/>
<id>${esc(url(WATCH_FEED))}</id>
<updated>${view.generated}</updated>
<author><name>${esc(site.name)}</name><uri>${esc(url('/'))}</uri></author>
<rights>${esc(site.disclosure)}</rights>
${entries.map((e) => e.xml).join('\n')}
</feed>
`;
}

// ---------------------------------------------------------------- the data file

const trackersOf = (site, list) => list.map((c) => ({ tracker: c.title, url: site.url + c.path, rows: c.rows }));
/** The same, for a document that was read: with the day the tracker read it and whether it changed after that day. */
const readersOf = (site, list) =>
  list.map((c) => ({ tracker: c.title, url: site.url + c.path, rows: c.rows, read: c.read, read_day_from: c.readFrom === 'note' ? "the tracker's note" : "the tracker's last-checked date", changed_since_read: c.changedSince }));

const documentOf = (site, item) => ({
  label: item.label,
  kind: item.kind === 'github' ? 'file in a GitHub repository' : 'IETF Internet-Draft',
  ...(item.kind === 'github' ? { repository: item.owner, path: item.where } : { draft: item.owner }),
  document_url: item.links.document,
});

const dateOf = (site, item) => ({
  id: item.id,
  date: item.at,
  ...(item.differ ? { dates_given_by_sources: item.days } : {}),
  what: item.what,
  who: item.who,
  kept: item.hand ? 'by hand' : 'read by code',
  sources: item.sources.map((s) => ({ label: s.label, url: s.url, read: s.read, ...(item.differ ? { date: s.date } : {}) })),
  bears_on: trackersOf(site, item.bearsOn),
});

/** The page's data as one object: what the page shows, and nothing it doesn't. */
export function watchData(site, view) {
  const strip = view.strip;
  return {
    title: WATCH_TITLE,
    url: `${site.url}/watch/`,
    generated: view.generated,
    built: view.today,
    how_to_cite: watchCitation(site, view),
    license: { name: WATCH_LICENSE.name, url: WATCH_LICENSE.url, not_covered: QUOTED_WORDS },
    about:
      "Made by code from GitHub's record of commits, pull requests and issues, from the IETF Datatracker, and from arXiv's record of each paper's versions. Not reviewed line by line. A title or a version line is a quotation in its author's own words. Dates are in UTC. Not legal or security advice.",
    disclosure: site.disclosure,
    this_week:
      strip.state === 'ok'
        ? {
            from: strip.week.from,
            to: strip.week.to,
            documents_changed: strip.changed.count,
            documents_read: strip.changed.of,
            new_draft_revisions: strip.revisions.count,
            drafts_read: strip.revisions.of,
            dates_coming: { from: strip.soon.from, to: strip.soon.to, count: strip.soon.count },
          }
        : null,
    changed_since_a_tracker_read_it: {
      rule: "A document's last change is dated after the day the tracker's note says it was read. A change on the same day is not counted. A changed file doesn't mean a quoted line changed.",
      citations_checked: (view.sinceRead ?? []).reduce((sum, t) => sum + t.read, 0),
      items: (view.sinceRead ?? []).flatMap((t) => t.changed.map((c) => ({ document: c.label, last_changed: c.changed, tracker: t.title, tracker_url: site.url + t.path, rows: c.rows, read: c.readDay }))),
    },
    documents: view.lines.map((line) => ({
      ...documentOf(site, line),
      last_changed: line.changed,
      ...(line.kind === 'github'
        ? { commit: line.commit, commit_title_quoted: line.title || null, version_line_quoted: line.version ?? null }
        : { revision: line.revision, state: line.state ?? null, expires: line.expires ?? null, revisions_cited_by_trackers: line.citedRevisions }),
      change_url: line.links.change,
      read_in_last_run: line.ok,
      last_read: line.lastRead,
      cited_by: readersOf(site, line.citedBy),
    })),
    papers: (view.papers ?? []).map((paper) => ({
      title_as_the_tracker_gives_it: paper.label,
      arxiv_id: paper.id,
      url: paper.links.document,
      version: paper.version,
      version_dated: paper.changed,
      first_posted: paper.first,
      version_url: paper.links.change,
      versions_named_by_tracker_notes: paper.citedVersions,
      read_in_last_run: paper.ok,
      last_read: paper.lastRead,
      cited_by: readersOf(site, paper.citedBy),
    })),
    papers_not_read_yet: (view.papersUnread ?? []).map((paper) => ({ title_as_the_tracker_gives_it: paper.label, arxiv_id: paper.id, url: paper.links.document, cited_by: trackersOf(site, paper.citedBy) })),
    my_own_work: view.own
      ? {
          as_of: view.today,
          trackers: view.own.trackers.map((t) => ({ tracker: t.title, url: site.url + t.path, rows: t.rows, last_checked: t.lastChecked, sources_read_here_every_day: t.readHere, of_those_changed_since_read: t.changedSince })),
          attack_catalog: {
            url: `${site.url}/attacks/`,
            published_attacks: view.own.attacks.count,
            describe_before_and_after_a_fix: view.own.attacks.fixed,
            say_what_is_still_open: view.own.attacks.open,
            newest: view.own.attacks.newest ? { title: view.own.attacks.newest.title, url: `${site.url}/attacks/#${view.own.attacks.newest.id}`, published: view.own.attacks.newest.published } : null,
          },
        }
      : null,
    documents_not_read_yet: view.unread.map((item) => ({ ...documentOf(site, item), cited_by: trackersOf(site, item.citedBy) })),
    sources_this_page_does_not_read: view.outOfReach,
    dates: { counted_from: view.today, coming: view.dated.coming.map((d) => dateOf(site, d)), passed: view.dated.passed.map((d) => dateOf(site, d)) },
    proposals: view.proposals.map((p) => ({
      name: p.name,
      url: p.url,
      state: p.state,
      ...(p.state ? { title_quoted: p.title || null, last_activity: p.updated, read_in_last_run: p.ok, last_read: p.lastRead } : {}),
      what_it_would_change: p.what,
      sentence_kept_by_hand_from_reading_on: p.read,
      bears_on: trackersOf(site, p.bearsOn),
    })),
  };
}

export const watchJson = (site, view) => `${JSON.stringify(watchData(site, view), null, 2)}\n`;

// ---------------------------------------------------------------- the CSV

/** One CSV field: always quoted, quotes doubled (RFC 4180). */
const field = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
/**
 * Somebody else's words in a cell: inside curly quotes, so the cell reads as a
 * quotation and can never start with a character a spreadsheet takes for a formula.
 */
const quotation = (text) => (text ? `\u201C${text}\u201D` : '');

/** The documents as one CSV, in the page's order: one row per document that has been read. */
export function watchCsv(site, view) {
  const head = ['Document', 'Kind', 'Repository or draft', 'Path', 'Last changed', 'Commit or revision', 'Commit title (quoted)', 'Version line (quoted)', 'State', 'Read in the last run', 'Last read', 'Document link', 'Change link', 'Cited by', 'Changed since read by', 'Data generated'];
  const rows = view.lines.map((line) => {
    const file = line.kind === 'github';
    return [
      line.label,
      file ? 'File in a GitHub repository' : 'IETF Internet-Draft',
      line.owner,
      file ? line.where : '',
      line.changed,
      file ? line.commit : `revision ${line.revision}`,
      file ? quotation(line.title) : '',
      file ? quotation(line.version) : '',
      file ? '' : (line.state ?? ''),
      line.ok ? 'yes' : 'no',
      line.lastRead,
      line.links.document,
      line.links.change,
      line.citedBy.map((c) => `${c.title}${c.rows.length ? ` (${rowCodes(c.rows).join(', ')})` : ''}`).join('; '),
      line.citedBy
        .filter((c) => c.changedSince)
        .map((c) => `${c.title} (read ${c.read})`)
        .join('; '),
      view.generated,
    ];
  });
  return `${[head, ...rows].map((row) => row.map(field).join(',')).join('\r\n')}\r\n`;
}
