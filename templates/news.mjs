import { esc } from './util.mjs';

// What's new on the site, newest first: pieces, trackers, answers, changes to a
// tracker's table and corrections. The build makes the list from the pages
// themselves (`newsOf` in build.mjs), so nothing is written twice.

/** One line per item: title, what changed (for an update), then date and kind. */
export function newsList(page, news) {
  return `<ul class="entries">
${news
  .map(
    (n) => `<li><a href="${page.url(n.path)}">${esc(n.title)}</a>
${n.note ? `<span class="entry-note">${esc(n.note)}</span>\n` : ''}<span class="label"><time datetime="${n.date}">${esc(n.dateText)}</time> · ${esc(n.kind)}</span></li>`,
  )
  .join('\n')}
</ul>`;
}

export function newPage(site, page, { news }) {
  return `<h1>New</h1>
<p>What's been added or changed on this site, newest first: writing, trackers, answers and corrections.</p>
${newsList(page, news)}`;
}
