import { esc } from './util.mjs';
import { buildNotes } from './writing.mjs';

// Spec 4.4: the prototype page must always carry this line.
export const PROTOTYPE_NOTICE = 'A personal, non-commercial prototype on a test network. No real money.';

/** Until Andrii confirms the repo is public, no link: the page says the code is being prepared. */
function codeLine(project) {
  return project.repo
    ? `<p>Code: <a href="${esc(project.repo)}">${esc(project.repo.replace(/^https:\/\//, ''))}</a> (${esc(project.license)})</p>`
    : `<p>The code is being prepared for release.</p>`;
}

/** A project's own tests: the attack catalog and the build notes. */
function testsList(page, { catalog, notes }) {
  return `<h2 id="attacks">Attacks</h2>
<ul class="entries">
<li><a href="${page.url(catalog.path)}">${esc(catalog.title)}</a>
<span class="entry-note">Each attack I've published: the question behind it, the test, and the result before and after the fix.</span>
<span class="label">${catalog.attacks.length} attacks · Updated <time datetime="${catalog.updated}">${esc(catalog.updatedText)}</time></span></li>
</ul>
<h2 id="build-notes">Build notes</h2>
${buildNotes(page, notes)}`;
}

/** `tests` is what a project marked `tests: true` in its front matter shows (see build.mjs). */
export function projectsIndex(site, page, { projects, tests, tool }) {
  return `<h1>Projects</h1>
<ul class="entries">
${projects
  .map(
    (p) => `<li><a href="${page.url(p.path)}">${esc(p.title)}</a>
<span class="entry-note">${esc(p.summary)}</span>
<span class="entry-note"><strong>${PROTOTYPE_NOTICE}</strong></span></li>`,
  )
  .join('\n')}
</ul>${
    tool
      ? `\n<h2 id="tools">Tools</h2>
<ul class="entries">
<li><a href="${page.url(tool.path)}">Check a seller before your agent pays</a>
<span class="entry-note">Paste the address of an API that charges over x402. The page reads its payment request and shows what it asks for, and whether the seller's own DNS lists the payout address. Nothing is paid.</span></li>
</ul>`
      : ''
  }${projects.some((p) => p.tests) ? `\n${testsList(page, tests)}` : ''}`;
}

export function projectPage(site, page, { project, tests }) {
  return `<article>
<header class="article-header">
<p class="label">Project · ${esc(project.license)}</p>
<h1>${esc(project.title)}</h1>
<p class="notice"><strong>${PROTOTYPE_NOTICE}</strong></p>
</header>
${project.html}
${tests ? `${testsList(page, tests)}\n` : ''}<h2>Code</h2>
${codeLine(project)}
</article>
<nav class="pager" aria-label="More"><p><a href="${page.url('/projects/')}">All projects</a></p></nav>`;
}
