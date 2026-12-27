// Small helpers shared by the templates.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for use in HTML content or a double-quoted attribute. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/**
 * Turn a site path ("/about/", "/css/site.css", "/about/#career") into a URL
 * relative to the page at `from`. Relative URLs keep the build portable: the
 * same files work at the domain root and under a subpath such as the GitHub
 * Pages mirror's default address.
 */
/** Links in Markdown content are written from the site root; make them work from the page they're on. */
export const siteLinks = (html, url) => html.replace(/href="(\/(?!\/)[^"]*)"/g, (m, path) => `href="${url(path)}"`);

export function relativeUrl(from, to) {
  const [path, hash] = to.split('#');
  const depth = from.split('/').filter(Boolean).length;
  const url = '../'.repeat(depth) + path.replace(/^\//, '') || './';
  return hash ? `${url}#${hash}` : url;
}

/** A tracker's title in two parts, split at its colon: "Bank terms for AI agents" and what it compares. */
export function trackerName({ title }) {
  const at = title.indexOf(': ');
  return at === -1 ? { name: title, rest: '' } : { name: title.slice(0, at), rest: title.slice(at + 2) };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Wrap every "Mon YYYY" in a <time> element with a machine-readable datetime. */
export function monthYearTimes(text) {
  return esc(text).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})\b/g, (match, mon, year) => {
    const month = String(MONTHS.indexOf(mon) + 1).padStart(2, '0');
    return `<time datetime="${year}-${month}">${match}</time>`;
  });
}

/**
 * A link to an outside profile: rel="me", with an arrow for sighted readers.
 * The build opens it in a new tab and tells screen readers so (newTabForOtherSites).
 */
export function profileLink({ name, url }) {
  return `<a href="${esc(url)}" rel="me external">${esc(name)}<span aria-hidden="true">&nbsp;↗</span></a>`;
}
