// Machine-readable files: Atom feeds, sitemap, robots.txt and llms.txt.
// Everything here uses absolute URLs on the real domain: feed readers,
// crawlers and AI assistants read these files away from the site.

import { esc } from './util.mjs';
import { articleBody } from './writing.mjs';

/** `/writing/x/` -> `https://andriibarabash.com/writing/x/` */
const absolute = (site) => (path) => site.url + path;

/**
 * One Atom feed with the full text of every piece in `pieces`, newest first.
 * Dates have no time of day in the content, so each one is midnight UTC:
 * the same input always gives the same file.
 */
export function atomFeed(site, { path, title, subtitle, alternate, pieces }) {
  const url = absolute(site);
  const stamp = (date) => `${date}T00:00:00Z`;
  const newest = pieces.reduce((max, p) => (p.date > max ? p.date : max), pieces[0].date);

  const entries = pieces.map((piece) => {
    // A note number in running text links to "#note-N" on the piece's own page;
    // in a feed that fragment would point at the feed, so it gets the page's URL.
    const body = articleBody({ url }, piece).replace(/href="#/g, `href="${url(piece.path)}#`);
    const html = `${body}${
      piece.original ? `\n<p>First published on LinkedIn: <a href="${esc(piece.original)}">${esc(piece.original)}</a></p>` : ''
    }`;
    return `<entry>
<title>${esc(piece.title)}</title>
<link rel="alternate" type="text/html" href="${esc(url(piece.path))}"/>
<id>${esc(url(piece.path))}</id>
<published>${stamp(piece.date)}</published>
<updated>${stamp(piece.date)}</updated>
<category term="${esc(piece.typeLabel)}"/>
<summary>${esc(piece.description)}</summary>
<content type="html">${esc(html)}</content>
</entry>`;
  });

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
<title>${esc(title)}</title>
<subtitle>${esc(subtitle)}</subtitle>
<link rel="self" type="application/atom+xml" href="${esc(url(path))}"/>
<link rel="alternate" type="text/html" href="${esc(url(alternate))}"/>
<id>${esc(url(path))}</id>
<updated>${stamp(newest)}</updated>
<author><name>${esc(site.name)}</name><uri>${esc(url('/'))}</uri></author>
<rights>${esc(site.disclosure)}</rights>
${entries.join('\n')}
</feed>
`;
}

/** Every indexable page. `lastmod` only where the content gives a real date. */
export function sitemap(site, pages) {
  const url = absolute(site);
  const rows = pages.map(
    (p) => `<url><loc>${esc(url(p.path))}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`,
  );
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>
`;
}

export function robotsTxt(site) {
  return `User-agent: *
Allow: /

Sitemap: ${site.url}/sitemap.xml
`;
}

/** A short plain-text summary for AI assistants, in the llms.txt format (llmstxt.org). */
export function llmsTxt(site, { pieces, projects, trackers, catalog, answers, watch }) {
  const url = absolute(site);
  const link = (title, path, note) => `- [${title}](${url(path)})${note ? `: ${note}` : ''}`;
  const pieceLine = (p) => link(p.title, p.path, `${p.typeLabel}, ${p.dateText}. ${p.description}`);
  const issues = pieces.filter((p) => p.type === 'newsletter').sort((a, b) => a.issue - b.issue);
  const others = pieces.filter((p) => p.type !== 'newsletter');

  return `# ${site.name}

> ${site.positioning} Based in ${site.location}.

${site.press_bio.trim()}

Contact: ${site.email}. ${site.contact_line}

${site.disclosure}

## Trackers

${trackers
  .map((t) => `${link(t.title, t.path, `last checked ${t.checkedText}. ${t.summary}`)}\n  - [The table as CSV](${url(t.csvPath)})`)
  .join('\n')}

## Attacks on my payout prototype

${catalog.attacks.map((a) => link(a.title, `${catalog.path}#${a.id}`, `${a.publishedText}. ${a.summary}`)).join('\n')}

## Answers

${answers.map((a) => link(a.title, a.path, `${a.answer} (Last checked ${a.checkedText}.)`)).join('\n')}

## Pages

${link('About', '/about/', 'bio, career timeline, education, a press bio in two lengths, topics and a headshot')}
${link('New', '/new/', 'everything added or changed on this site, newest first')}
${link('Trackers', '/trackers/', 'tables kept up to date and re-checked every month, each with a CSV')}
${watch?.generated ? `${link('Agent payments: what changed', '/watch/', 'the last change to each specification file and draft the trackers cite, read by code from GitHub and the IETF Datatracker')}\n` : ''}${link('Attacks', '/attacks/', 'every attack Andrii has published against his own payout prototype, with the result before and after the fix')}
${link('Answers', '/answers/', 'short answers to questions about AI agents that pay, with the evidence')}
${link('Writing', '/writing/', 'every report, newsletter issue, build note and selected post, in full, grouped by kind')}
${link('Money, Moved', '/money-moved/', 'the weekly newsletter on how AI agents will move money, every issue in order')}
${link('Projects', '/projects/', projects.map((p) => p.title).join(', '))}
${link('Contact', '/contact/', 'email address and vCard')}

## Money, Moved issues

${issues.map(pieceLine).join('\n')}

## Reports, build notes and posts

${others.map(pieceLine).join('\n')}

## Projects

${projects.map((p) => link(p.title, p.path, p.summary)).join('\n')}

## Profiles

${site.social.map((s) => `- [${s.name}](${s.url})`).join('\n')}

## Feeds

${link('All writing (Atom)', '/feed.xml')}
${link('Money, Moved only (Atom)', '/money-moved/feed.xml')}${
    watch?.generated
      ? `\n${link('Agent payments: what changed (Atom)', '/watch/feed.xml', 'one entry per specification document for its last change, and one per proposal')}\n\n## Data\n\n${link('Agent payments: what changed, the data (JSON)', '/watch/watch.json')}\n${link('Agent payments: what changed, the documents (CSV)', '/watch/watch.csv')}`
      : ''
  }
`;
}
