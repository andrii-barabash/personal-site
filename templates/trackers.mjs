import { esc, siteLinks } from './util.mjs';
import { reportArticle } from './writing.mjs';

// Trackers: tables kept up to date and re-checked against their sources.
// Each one lives in content/trackers/<slug>/index.md and gets a page, a CSV
// of its table and Dataset structured data (see build.mjs and README).

/** The license for every tracker's table and CSV (Andrii's choice, 2026-12-11). The text around them isn't covered. */
export const TRACKER_LICENSE = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };

/** The one-line citation shown on the page. */
export function citation(site, tracker) {
  return `${site.name}, "${tracker.title}", ${site.url.replace(/^https:\/\//, '')}${tracker.path}, last checked ${tracker.checkedText}.`;
}

export function trackersIndex(site, page, { trackers }) {
  return `<h1>Trackers</h1>
<p>Tables I keep up to date. Each one is re-checked against the companies' own pages and terms once a month, shows when it was last checked, when the next check is due and what changed, and comes with a CSV of the table.</p>
<ul class="entries">
${trackers
  .map(
    (t) => `<li><a href="${page.url(t.path)}">${esc(t.title)}</a>
<span class="entry-note">${esc(t.summary)}</span>
<span class="label">Last checked <time datetime="${t.last_checked}">${esc(t.checkedText)}</time> · next check by <time datetime="${t.next_check}">${esc(t.nextCheckText)}</time></span></li>`,
  )
  .join('\n')}
</ul>${
    site.watch_live
      ? `\n<p>Many of these tables cite specification files and drafts. <a href="${page.url('/watch/')}">Agent payments: what changed</a> shows the last change to each one.</p>`
      : ''
  }`;
}

/**
 * A tracker reads like a report: text in the column, tables across the frame.
 * `readMore` is the list of { title, path } from its read_more, shown at the end.
 */
export function trackerPage(site, page, { tracker, report, readMore = [], sinceRead = '' }) {
  const { url } = page;
  const header = `<header class="article-header">
<p class="label">Tracker</p>
<h1>${esc(tracker.title)}</h1>
<p class="label">Last checked <time datetime="${tracker.last_checked}">${esc(tracker.checkedText)}</time> · Checked monthly, next by <time datetime="${tracker.next_check}">${esc(tracker.nextCheckText)}</time> · First published <time datetime="${tracker.first_published}">${esc(tracker.publishedText)}</time>${report ? ` as a <a href="${url(report.path)}">report</a>` : ''} · <a href="${url(tracker.csvPath)}" download>Download the table (CSV)</a></p>
<p class="label">How to cite this page: ${esc(citation(site, tracker))}</p>${sinceRead ? `\n${sinceRead}` : ''}
<p class="label">License: the table and its CSV are under <a href="${TRACKER_LICENSE.url}">${TRACKER_LICENSE.name}</a>. Reuse them with the citation above.</p>
</header>`;
  const more = readMore.length
    ? `<h2 id="read-more">Read more</h2>\n<ul>\n${readMore.map((r) => `<li><a href="${url(r.path)}">${esc(r.title)}</a></li>`).join('\n')}\n</ul>\n`
    : '';
  return `${reportArticle({ ...tracker, html: siteLinks(tracker.html, url) + more }, header)}
<nav class="pager" aria-label="More trackers"><p><a href="${url('/trackers/')}">All trackers</a></p></nav>`;
}

/** One CSV field: always quoted, quotes doubled (RFC 4180). */
const field = (value) => `"${String(value).replaceAll('"', '""')}"`;

/**
 * The tracker's tables as one CSV: a group column, the table's own columns, sources and
 * the check date. A row added after the last full check carries the day its sources were read.
 */
export function trackerCsv(tracker) {
  const head = ['Group', tracker.columns[0], 'Scope', ...tracker.columns.slice(1), 'Sources', 'Last checked'];
  const rows = tracker.rows.map((r) => [r.group, r.product, r.scope, ...r.cells, r.sources.join(' '), r.read > tracker.last_checked ? r.read : tracker.last_checked]);
  return `${[head, ...rows].map((row) => row.map(field).join(',')).join('\r\n')}\r\n`;
}
