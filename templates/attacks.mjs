import { esc, siteLinks } from './util.mjs';

// The attack catalog: every attack Andrii has published against his payout
// prototype, newest first, one section each with its own stable anchor.
// The entries live in content/attacks/index.md (see build.mjs and README).

/** The parts of an entry, in the order they're shown. "Result" stands in for before and after when nothing was fixed. */
export const ATTACK_FIELDS = [
  ['question', 'The question'],
  ['asked_by', 'Who asked'],
  ['test', 'What the test did'],
  ['before', 'Before the fix'],
  ['after', 'After the fix'],
  ['result', 'Result'],
  ['open', 'Still open'],
];

export function attacksPage(site, page, { catalog }) {
  const { url } = page;
  const href = (source) => (source.startsWith('/') ? url(source) : source);
  const entries = catalog.attacks.map(
    (a) => `<section class="attack" id="${a.id}" aria-labelledby="${a.id}-title">
<h2 id="${a.id}-title">${esc(a.title)}</h2>
<p class="label">Published <time datetime="${a.published}">${esc(a.publishedText)}</time> in <a href="${esc(href(a.source))}">${esc(a.sourceTitle)}</a> · <a href="#${a.id}">Link to this attack</a></p>
${ATTACK_FIELDS.filter(([key]) => a.html[key])
  .map(([key, label]) => `<p><strong>${label}.</strong> ${siteLinks(a.html[key], url)}</p>`)
  .join('\n')}
</section>`,
  );
  return `<article>
<header class="article-header">
<h1>${esc(catalog.title)}</h1>
<p class="label">Last updated <time datetime="${catalog.updated}">${esc(catalog.updatedText)}</time> · ${catalog.attacks.length} attacks</p>
</header>
${siteLinks(catalog.html, url)}${entries.join('\n')}
</article>`;
}
