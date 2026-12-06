import { esc } from './util.mjs';

// Spec 4.4: the prototype page must always carry this line.
export const PROTOTYPE_NOTICE = 'A personal, non-commercial prototype on a test network. No real money.';

/** Until Andrii confirms the repo is public, no link: the page says the code is being prepared. */
function codeLine(project) {
  return project.repo
    ? `<p>Code: <a href="${esc(project.repo)}">${esc(project.repo.replace(/^https:\/\//, ''))}</a> (${esc(project.license)})</p>`
    : `<p>The code is being prepared for release.</p>`;
}

export function projectsIndex(site, page, { projects }) {
  return `<h1>Projects</h1>
<ul class="entries">
${projects
  .map(
    (p) => `<li><a href="${page.url(p.path)}">${esc(p.title)}</a>
<span class="entry-note">${esc(p.summary)}</span>
<span class="entry-note"><strong>${PROTOTYPE_NOTICE}</strong></span></li>`,
  )
  .join('\n')}
</ul>`;
}

export function projectPage(site, page, { project }) {
  return `<article>
<header class="article-header">
<p class="label">Project · ${esc(project.license)}</p>
<h1>${esc(project.title)}</h1>
<p class="notice"><strong>${PROTOTYPE_NOTICE}</strong></p>
</header>
${project.html}
<h2>Code</h2>
${codeLine(project)}
</article>
<nav class="pager" aria-label="More"><p><a href="${page.url('/projects/')}">All projects</a></p></nav>`;
}
