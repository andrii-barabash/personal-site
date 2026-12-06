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
<p class="label">Every Money, Moved issue in order: <a href="${url('/money-moved/')}">Money, Moved</a>. Feeds: <a href="${url('/feed.xml')}">all writing</a> · <a href="${url('/money-moved/feed.xml')}">Money, Moved only</a></p>`;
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

function sources(piece) {
  if (piece.type === 'newsletter' || !piece.original) return '';
  const items = (piece.sources ?? []).map((s) => {
    const at = s.lastIndexOf(': http');
    if (at === -1) return `<li>${esc(s)}</li>`;
    const link = s.slice(at + 2);
    return `<li>${esc(s.slice(0, at))}: <a href="${esc(link)}">${esc(link)}</a></li>`;
  });
  const body = items.length
    ? `<ul class="sources">\n${items.join('\n')}\n</ul>`
    : `<p>Sources are in the first comment of the <a href="${esc(piece.original)}">original post</a>.</p>`;
  return `<section aria-labelledby="sources">
<h2 id="sources">Sources</h2>
${body}
</section>`;
}

/** The article body plus its sources: used on the page and, unchanged, in the feeds. */
export function articleBody(page, piece) {
  const cover = piece.cover
    ? `<img class="cover" src="${page.url(`${piece.path}cover.png`)}" alt="${esc(piece.coverAlt)}" width="${piece.cover.width}" height="${piece.cover.height}">\n`
    : '';
  return `${cover}${piece.html}${sources(piece)}`;
}

export function piecePage(site, page, { piece, prev, next }) {
  const { url } = page;
  const series = piece.type === 'newsletter' ? ` · ${esc(piece.series)}, issue ${piece.issue}` : '';
  const issueNav =
    piece.type === 'newsletter'
      ? `<nav class="pager" aria-label="Money, Moved issues">
${prev ? `<p>Previous issue: <a href="${url(prev.path)}" rel="prev">${esc(prev.title)}</a></p>` : ''}
${next ? `<p>Next issue: <a href="${url(next.path)}" rel="next">${esc(next.title)}</a></p>` : ''}
<p><a href="${url('/money-moved/')}">Every issue of Money, Moved</a> · <a href="${url('/writing/')}">All writing</a></p>
</nav>`
      : `<nav class="pager" aria-label="More writing"><p><a href="${url('/writing/')}">All writing</a></p></nav>`;

  return `<article>
<header class="article-header">
<p class="label">${esc(piece.typeLabel)}${series}</p>
<h1>${esc(piece.title)}</h1>
<p class="label"><time datetime="${piece.date}">${esc(piece.dateText)}</time>${
    piece.original
      ? ` · <a href="${esc(piece.original)}">First published on LinkedIn<span aria-hidden="true">&nbsp;↗</span><span class="vh"> (external site)</span></a>`
      : ' · First published here'
  }</p>
</header>
${articleBody(page, piece)}
</article>
${issueNav}`;
}
