import { esc } from './util.mjs';
import { jsonLdScript } from './structured-data.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// A short hash of the stylesheet, added to its URL so a browser that cached an
// older copy fetches the new one whenever the styles change.
const CSS_VERSION = createHash('sha256')
  .update(readFileSync(new URL('../static/css/site.css', import.meta.url)))
  .digest('hex')
  .slice(0, 8);

// Only same-origin resources may load. This also enforces "no third-party
// requests at runtime". The site ships no JavaScript, so scripts are off.
const CSP = "default-src 'self'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

const NAV = [
  { href: '/writing/', label: 'Writing' },
  { href: '/trackers/', label: 'Trackers' },
  { href: '/projects/', label: 'Projects' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
];

/**
 * The page shell shared by every page.
 * `page.url(path)` turns a site path into a URL that works from this page.
 * `page.image` is the share image ({ path, width, height, alt }); `page.jsonLd` is optional.
 * `page.wide` widens the main area for a report, whose tables need the room.
 */
export function layout(site, page, main) {
  const { url, image } = page;
  const canonical = site.url + page.path;
  // Every page shows body text and the site name, so both faces load early and
  // the name and titles do not change shape as the page loads.
  const preloads = ['IBMPlexSans-Regular-Latin1.woff2', 'IBMPlexSansCondensed-SemiBold-Latin1.woff2']
    .map((file) => `<link rel="preload" href="${url(`/fonts/${file}`)}" as="font" type="font/woff2" crossorigin>`)
    .join('\n');

  const feeds = [{ href: '/feed.xml', title: `${site.name}: all writing` }, ...(page.feeds ?? [])]
    .map(({ href, title }) => `<link rel="alternate" type="application/atom+xml" title="${esc(title)}" href="${url(href)}">`)
    .join('\n');

  const nav = NAV.map(({ href, label }) => {
    const current = page.path === href ? ' aria-current="page"' : '';
    return `<li><a href="${url(href)}"${current}>${label}</a></li>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="${esc(page.ogType ?? 'website')}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(site.url + image.path)}">
<meta property="og:image:width" content="${image.width}">
<meta property="og:image:height" content="${image.height}">
<meta property="og:image:alt" content="${esc(image.alt)}">
${page.published ? `<meta property="article:published_time" content="${page.published}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F2F2F2">
${preloads}
<link rel="stylesheet" href="${url('/css/site.css')}?v=${CSS_VERSION}">
<link rel="icon" href="${url('/favicon.svg')}" type="image/svg+xml">
${feeds}
${page.jsonLd ? `${jsonLdScript(page.jsonLd)}\n` : ''}</head>
<body${page.wide ? ' class="wide"' : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
<a class="site-name" href="${url('/')}"${page.path === '/' ? ' aria-current="page"' : ''}>${esc(site.name)}</a>
<nav aria-label="Main"><ul>${nav}</ul></nav>
</header>
<main id="main" class="${esc(page.mainClass ?? '')}">
${main}
</main>
<footer class="site-footer">
<p>${esc(site.disclosure)}</p>
</footer>
</body>
</html>
`;
}
