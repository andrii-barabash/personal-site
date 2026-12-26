// "On this page": the links to a page's own sections.

/** A row of links, each { href, title } with an optional count. The titles are HTML. */
export function jumpLinks(items) {
  return `<ul class="inline-list">${items.map(({ href, title, count }) => `<li><a href="${href}">${title}</a>${count === undefined ? '' : ` ${count}`}</li>`).join('')}</ul>`;
}

/** The links at the top of a list that is grouped by kind or topic. Each group is { id, title, count }. */
export function groupLinks(groups) {
  return `<nav class="label on-this-page" aria-label="On this page">${jumpLinks(groups.map((g) => ({ ...g, href: `#${g.id}` })))}</nav>`;
}

/** A heading's words, as HTML without tags. */
export const wordsOf = (inner) => inner.replace(/<sup\b[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, '').trim();

/** A heading's short name: the words before its colon, "US law" for "US law: what Regulation E says". */
export const shortName = (words) => words.split(': ')[0];

/** "What this month's research shows" -> "what-this-months-research-shows" */
const anchorOf = (words) =>
  words
    .replace(/&[^;\s]+;/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Adds a contents list to the header of a long page, and an anchor to every heading
 * it links to: each section and, where a section's tables are in groups, each group.
 * A heading with a colon is listed by the words before it ("US law: what Regulation E
 * says" as "US law"), and its anchor is made from the same words. Applied to the page
 * only, so the feeds keep a piece exactly as it was published.
 */
export function withContents(html, where) {
  const taken = new Set(['on-this-page', ...[...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])]);
  const [before, ...sections] = html.split(/(?=<h2\b)/);
  const full = sections.map((s) => wordsOf(s.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)[1]));
  const short = full.map(shortName);
  const titles = full.map((words, i) => (short.indexOf(short[i]) === short.lastIndexOf(short[i]) ? short[i] : words));

  const anchor = (words) => {
    const id = anchorOf(words);
    if (!id || taken.has(id)) throw new Error(`${where}: two headings need the anchor "#${id}"; reword one`);
    taken.add(id);
    return id;
  };
  const links = [];
  const groups = [];
  const body = sections.map((section, i) => {
    let out = section.replace(/^<h2\b([^>]*)>/, (tag, attrs) => {
      const own = attrs.match(/\sid="([^"]+)"/)?.[1];
      // An attack's section has an anchor of its own, which the heading labels.
      const labelled = own && html.match(new RegExp(`\\sid="([^"]+)" aria-labelledby="${own}"`))?.[1];
      const id = labelled ?? own ?? anchor(titles[i]);
      links.push({ href: `#${id}`, title: titles[i] });
      return own ? tag : `<h2 id="${id}"${attrs}>`;
    });
    if (out.includes('<table')) {
      const items = [];
      out = out.replace(/<h3>([\s\S]*?)<\/h3>/g, (tag, inner) => {
        const id = anchor(wordsOf(inner));
        items.push({ href: `#${id}`, title: wordsOf(inner) });
        return `<h3 id="${id}">${inner}</h3>`;
      });
      if (items.length) groups.push({ title: titles[i], items });
    }
    return out;
  });

  const nav = `<nav class="label contents no-print" aria-labelledby="on-this-page">
<p id="on-this-page">On this page</p>
${jumpLinks(links)}
${groups.map((g) => `<p>In ${g.title[0].toLowerCase()}${g.title.slice(1)}</p>\n${jumpLinks(g.items)}\n`).join('')}</nav>
`;
  // A table's title stays at the top of the screen while its table scrolls, and a link
  // to something already there goes nowhere. So the anchor sits on the block around both.
  const page = [before, ...body].join('').replace(/(<div class="table-block[^>]*)(>\s*<h[23])( id="[^"]+")/g, '$1$3$2');
  const at = page.indexOf('</header>');
  if (at === -1) throw new Error(`${where}: no header to put the contents in`);
  return page.slice(0, at) + nav + page.slice(at);
}
