import { esc } from './util.mjs';

/** One line in a list of pieces: title, then date and type. */
function entry(page, piece, label = piece.typeLabel) {
  return `<li><a href="${page.url(piece.path)}">${esc(piece.title)}</a>
<span class="label"><time datetime="${piece.date}">${esc(piece.dateText)}</time> · ${esc(label)}</span></li>`;
}

export function latestList(page, pieces) {
  return `<ul class="entries">\n${pieces.map((p) => entry(page, p)).join('\n')}\n</ul>`;
}

export function writingIndex(site, page, { pieces }) {
  const { url } = page;
  return `<h1>Writing</h1>
<p>Money, Moved newsletter issues, build notes and selected posts, archived here in full. Each one first appeared on LinkedIn.</p>
<ul class="entries">
${pieces.map((p) => entry(page, p)).join('\n')}
</ul>
<p class="label">Every Money, Moved issue in order: <a href="${url('/money-moved/')}">Money, Moved</a>. Short answers with the evidence: <a href="${url('/answers/')}">Answers</a>. Tables kept up to date: <a href="${url('/trackers/')}">Trackers</a>. Attacks on my own payout prototype: <a href="${url('/attacks/')}">Attacks</a>. Feeds: <a href="${url('/feed.xml')}">all writing</a> · <a href="${url('/money-moved/feed.xml')}">Money, Moved only</a></p>`;
}

export function moneyMoved(site, page, { issues }) {
  const { url } = page;
  const first = issues[0];
  return `<h1>Money, Moved</h1>
<p>A weekly newsletter on how AI agents will move money. The first issue came out on <time datetime="${first.date}">${esc(first.dateText)}</time>. Every issue is archived here in full; each one first appeared on LinkedIn.</p>
<ol class="entries">
${issues.map((p) => entry(page, p, `Issue ${p.issue}`)).join('\n')}
</ol>
<p class="label">Feed: <a href="${url('/money-moved/feed.xml')}">Money, Moved</a> · <a href="${url('/writing/')}">All writing</a></p>`;
}

// A piece with no sources list shows no Sources section: build notes report Andrii's own tests,
// and newsletter issues carry their links inline.
function sources(piece) {
  if (piece.type === 'newsletter' || !piece.original || !piece.sources?.length) return '';
  const items = piece.sources.map((s) => {
    const at = s.lastIndexOf(': http');
    if (at === -1) return `<li>${esc(s)}</li>`;
    const link = s.slice(at + 2);
    return `<li>${esc(s.slice(0, at))}: <a href="${esc(link)}">${esc(link)}</a></li>`;
  });
  return `<section aria-labelledby="sources">
<h2 id="sources">Sources</h2>
<ul class="sources">
${items.join('\n')}
</ul>
</section>`;
}

/** The article body plus its sources: used on the page and, unchanged, in the feeds. */
export function articleBody(page, piece) {
  const cover = piece.cover
    ? `<img class="cover" src="${page.url(`${piece.path}cover.png`)}" alt="${esc(piece.coverAlt)}" width="${piece.cover.width}" height="${piece.cover.height}">\n`
    : '';
  return `${cover}${piece.html}${sources(piece)}`;
}

/**
 * The pages that keep a piece's subject up to date (trackers, answers, the
 * attack catalog), listed after it. They sit outside the <article>, so the
 * piece stays word for word as published, on the page and in the feeds.
 */
function keptList(page, kept) {
  if (!kept.length) return '';
  return `<aside class="kept" aria-labelledby="kept-up-to-date">
<h2 id="kept-up-to-date">Kept up to date</h2>
<ul class="entries">
${kept
  .map(
    (k) => `<li><a href="${page.url(k.path)}">${esc(k.title)}</a>
<span class="label">${esc(k.kind)}, ${esc(k.when)} <time datetime="${k.date}">${esc(k.dateText)}</time></span></li>`,
  )
  .join('\n')}
</ul>
</aside>
`;
}

export function piecePage(site, page, { piece, prev, next, tracker, kept = [] }) {
  const { url } = page;
  const more = keptList(page, kept);
  const series = piece.type === 'newsletter' ? ` · ${esc(piece.series)}, issue ${piece.issue}` : '';
  const issueNav =
    piece.type === 'newsletter'
      ? `<nav class="pager" aria-label="Money, Moved issues">
${prev ? `<p>Previous issue: <a href="${url(prev.path)}" rel="prev">${esc(prev.title)}</a></p>` : ''}
${next ? `<p>Next issue: <a href="${url(next.path)}" rel="next">${esc(next.title)}</a></p>` : ''}
<p><a href="${url('/money-moved/')}">Every issue of Money, Moved</a> · <a href="${url('/writing/')}">All writing</a></p>
</nav>`
      : `<nav class="pager" aria-label="More writing"><p><a href="${url('/writing/')}">All writing</a></p></nav>`;

  const header = `<header class="article-header">
<p class="label">${esc(piece.typeLabel)}${series}</p>
<h1>${esc(piece.title)}</h1>
<p class="label"><time datetime="${piece.date}">${esc(piece.dateText)}</time>${
    piece.original
      ? ` · <a href="${esc(piece.original)}">First published on LinkedIn<span aria-hidden="true">&nbsp;↗</span></a>`
      : ' · First published here'
  }</p>${
    tracker
      ? `\n<p class="label">This table is kept up to date in a tracker: <a href="${url(tracker.path)}">${esc(tracker.title)}</a>, last checked <time datetime="${tracker.last_checked}">${esc(tracker.checkedText)}</time>.</p>`
      : ''
  }
</header>`;

  const article =
    piece.type === 'report'
      ? reportArticle(piece, header)
      : `<article>
${header}
${articleBody(page, piece)}
</article>`;
  return `${article}
${more}${issueNav}`;
}

/**
 * A report reads like a paper. On a wide screen the text keeps the site's
 * 65-character column, and the sections with tables break out to the full
 * width of the page, so no table scrolls; each row's sources sit at its right
 * end, level with the row they back. On a narrow screen everything is one
 * column and each table row is stacked. The page keeps the Markdown's order,
 * so screen readers and the feeds read it in the same order as the source file.
 */
export function reportArticle(piece, header) {
  const sections = piece.html.split(/(?=<h2[\s>])/);
  const blocks = [];
  for (const html of sections) {
    const wide = html.includes('<table');
    if (blocks.at(-1)?.wide === wide) blocks.at(-1).html += html;
    else blocks.push({ wide, html });
  }
  return `<article class="report">
${header}
${blocks.map((b) => `<div class="${b.wide ? 'report-wide' : 'report-text'}">\n${b.html}</div>`).join('\n')}
</article>`;
}
