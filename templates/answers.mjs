import { esc } from './util.mjs';

// Answer pages: one question each, answered in the first paragraph, then the
// evidence with links to the primary sources, then links to the longer pieces.
// Each one lives in content/answers/<slug>/index.md (see build.mjs and README).

/** Links inside an answer's text are written from the site root; make them work from this page. */
const siteLinks = (html, url) => html.replace(/href="(\/(?!\/)[^"]*)"/g, (m, path) => `href="${url(path)}"`);

export function answersIndex(site, page, { answers }) {
  return `<h1>Answers</h1>
<p>Short answers to questions about AI agents that pay. Each one starts with the answer, then shows the evidence with links to the companies' and regulators' own pages, and says when it was last checked.</p>
<ul class="entries">
${answers
  .map(
    (a) => `<li><a href="${page.url(a.path)}">${esc(a.title)}</a>
<span class="label">Last checked <time datetime="${a.last_checked}">${esc(a.checkedText)}</time></span></li>`,
  )
  .join('\n')}
</ul>`;
}

/** `readMore` is the list of { title, path } the answer links to at the end. */
export function answerPage(site, page, { answer, readMore }) {
  const { url } = page;
  return `<article>
<header class="article-header">
<p class="label">Answer</p>
<h1>${esc(answer.title)}</h1>
<p class="label">Last checked <time datetime="${answer.last_checked}">${esc(answer.checkedText)}</time></p>
</header>
${siteLinks(answer.html, url)}<section aria-labelledby="read-more">
<h2 id="read-more">Read more</h2>
<ul>
${readMore.map((r) => `<li><a href="${url(r.path)}">${esc(r.title)}</a></li>`).join('\n')}
</ul>
</section>
</article>
<nav class="pager" aria-label="More answers"><p><a href="${url('/answers/')}">All answers</a></p></nav>`;
}
