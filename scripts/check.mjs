// npm run check: the acceptance checks from spec section 10, plus a
// word-for-word check of the archived writing (13), the rule that links to
// other sites open in a new tab (14), checks on the trackers (15, 16), on
// what pages offer (17), on the length of titles and descriptions (18), on the
// lists that lead to every page (19), on the contents of long pages (20), on
// the titles and column names that stay in view beside every table (21) and on
// the watch page, its data file and its two hand-kept lists (22).
//
//   npm run check                         every check, Lighthouse included
//   npm run check -- --skip-lighthouse    without Lighthouse (no network needed)
//   npm run check -- --skip-clone         without the clean-clone build
//   npm run check -- --deploy             as the deploy builds run it: a tracker
//                                         past its monthly check warns instead
//                                         of failing, so a fix can still ship
//   npm run check -- --today=2027-01-20   as if run on that day (checks 15 and 22)
//
// Builds the working tree into dist/ first. Exits with 1 if any check fails;
// warnings are printed but don't fail the run.

import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { parse as parseYaml } from 'yaml';
import { serve } from './serve.mjs';
import { collectWatchSources, linksOf, paperLinks } from './watch.mjs';
import { RESULT_MARKER, TOOL_PATH, VALUE_MARKER } from '../lib/seller-check.mjs';
import { checkDates, checkProposals, classifyProposal, isDay as isRealDay, proposalUrl, utcDay } from './watch-lists.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const args = new Set(process.argv.slice(2));
// The day /watch/ counts days from. Every build this run starts uses the same
// one, so two builds are identical even across midnight: the UTC day, or the
// day --today names.
const WATCH_DAY = [...args].find((a) => a.startsWith('--today='))?.slice('--today='.length) ?? utcDay();
process.env.WATCH_TODAY = WATCH_DAY;

// Lighthouse is fetched on demand with npx, pinned here; it is not a dependency of the site.
const LIGHTHOUSE = 'lighthouse@13.7.0';
const LIGHTHOUSE_MIN = 95;
const WEIGHT_LIMIT = 100_000; // bytes per page, images excluded (spec section 5)

// ---------------------------------------------------------------- helpers

const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

async function walk(dir) {
  const out = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => byName(a.name, b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

function run(command, argv, cwd = ROOT) {
  const result = spawnSync(command, argv, { cwd, encoding: 'utf8' });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().split('\n').slice(-8).join('\n    ');
    throw new Error(`\`${command} ${argv.join(' ')}\` failed:\n    ${output}`);
  }
  return result.stdout;
}

async function readFrontMatter(path) {
  const text = (await readFile(path, 'utf8')).replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return match ? { data: parseYaml(match[1]) ?? {}, body: match[2] } : { data: {}, body: text };
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, ref) => {
    if (ref[0] === '#') return String.fromCodePoint(ref[1].toLowerCase() === 'x' ? parseInt(ref.slice(2), 16) : Number(ref.slice(1)));
    return ENTITIES[ref.toLowerCase()] ?? match;
  });
}

/** Visible text of an HTML fragment, whitespace collapsed. */
const textOf = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/** Letters and digits only: the words a reader sees, without markup or punctuation. */
const wordsOf = (text) => text.match(/[\p{L}\p{N}]+/gu) ?? [];

/** The words of a Markdown text as a reader sees them: link text stays, link targets go. */
const markdownWords = (md) =>
  wordsOf(
    decode(
      md
        .replace(/^\[\^[^\]\s]+\]:\s+/gm, '') // a note's id where it is defined
        .replace(/\[\^[^\]\s]+\]/g, ' ') // where a note is cited
        .replace(/!\[[^\]]*\]\((?:[^()\s]|\([^()]*\))*\)/g, ' ') // images: alt text is not body text
        .replace(/\]\((?:[^()\s]|\([^()]*\))+(?:\s+"[^"]*")?\)/g, '] ') // link targets
        .replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1'), // Markdown escapes
    ),
  );

/** Every tag in an HTML document: its name and its attributes. */
function tagsOf(html) {
  const tags = [];
  for (const match of html.matchAll(/<([a-zA-Z][\w-]*)((?:\s+[^\s=>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g)) {
    const attrs = {};
    for (const a of match[2].matchAll(/([^\s=>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    }
    tags.push({ name: match[1].toLowerCase(), attrs, index: match.index });
  }
  return tags;
}

/** Small well-formedness test for XML: balanced tags, one root, escaped "<" and "&". */
function xmlProblems(xml) {
  const problems = [];
  const body = xml
    .replace(/^<\?xml[^?]*\?>\s*/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  const stack = [];
  let roots = 0;
  const token = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|<|&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g;
  for (const m of body.matchAll(token)) {
    if (m[0] === '<') problems.push(`stray "<" at character ${m.index}`);
    else if (m[0] === '&') problems.push(`unescaped "&" at character ${m.index}`);
    else if (m[1]) {
      const open = stack.pop();
      if (open !== m[2]) problems.push(`</${m[2]}> closes <${open}>`);
    } else {
      if (!stack.length) roots += 1;
      if (!m[4]) stack.push(m[2]);
    }
  }
  if (stack.length) problems.push(`<${stack.at(-1)}> is never closed`);
  if (roots !== 1) problems.push(`${roots} root elements instead of 1`);
  return problems;
}

/** WCAG relative luminance and contrast ratio of two #rrggbb colors. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const kb = (bytes) => `${(bytes / 1000).toFixed(1)} KB`;

// ---------------------------------------------------------------- the site

const { data: site, body: bio } = await readFrontMatter(join(ROOT, 'content', 'site.md'));
const HOST = new URL(site.url).host;

/** Map a URL on this site to the file in dist/ that serves it, or null. */
function fileForUrl(url) {
  if (url.host !== HOST) return null;
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = join(DIST, path);
  return file.startsWith(DIST + sep) && existsSync(file) ? file : null;
}

function pathOf(file) {
  const rel = relative(DIST, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  return rel.endsWith('/index.html') ? `/${rel.slice(0, -'index.html'.length)}` : `/${rel}`;
}

// ---------------------------------------------------------------- checks

const results = [];

async function check(title, fn) {
  const out = { problems: [], warnings: [], notes: [] };
  try {
    await fn(out);
  } catch (error) {
    out.problems.push(error.message);
  }
  results.push({ title, ...out });
  const mark = out.problems.length ? '✗' : '✓';
  console.log(`\n${mark} ${title}`);
  for (const p of out.problems.slice(0, 15)) console.log(`    FAIL  ${p}`);
  if (out.problems.length > 15) console.log(`    ... and ${out.problems.length - 15} more`);
  for (const w of out.warnings) console.log(`    warn  ${w}`);
  for (const n of out.notes) console.log(`          ${n}`);
}

/** Hash every file in a folder, so two builds can be compared byte for byte. */
async function treeHash(dir) {
  const hash = createHash('sha256');
  for (const file of await walk(dir)) {
    hash.update(relative(dir, file));
    hash.update(await readFile(file));
  }
  return hash.digest('hex');
}

// 1. Build from a clean clone, twice, and compare.
await check('1. Builds from a clean clone with only npm install and npm run build', async (out) => {
  if (args.has('--skip-clone')) return out.warnings.push('skipped (--skip-clone)');
  const head = run('git', ['rev-parse', '--short', 'HEAD']).trim();
  const tmp = await mkdtemp(join(tmpdir(), 'site-check-'));
  try {
    run('git', ['clone', '--quiet', '--no-hardlinks', ROOT, tmp]);
    run('npm', ['install', '--no-audit', '--no-fund', '--prefer-offline', '--loglevel=error'], tmp);
    run('npm', ['run', 'build'], tmp);
    const first = await treeHash(join(tmp, 'dist'));
    run('npm', ['run', 'build'], tmp);
    if ((await treeHash(join(tmp, 'dist'))) !== first) out.problems.push('two builds of the same commit are not identical');
    out.notes.push(`commit ${head} builds, and building it twice gives byte-identical output`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
  if (run('git', ['status', '--porcelain']).trim()) {
    out.notes.push('uncommitted changes are not in this test; the checks below use the working tree');
  }
});

// The rest checks the working tree. --allow-todo lets the build finish so check 10 can list what's left.
run(process.execPath, [join(ROOT, 'build.mjs'), '--allow-todo']);

const files = await walk(DIST);
const textFiles = files.filter((f) => /\.(html|xml|txt|vcf|css|csv)$/.test(f));
const text = new Map(await Promise.all(textFiles.map(async (f) => [f, await readFile(f, 'utf8')])));
const pages = files
  .filter((f) => f.endsWith('.html'))
  .map((file) => ({ file, path: pathOf(file), html: text.get(file), tags: tagsOf(text.get(file)) }));
const pieces = pages.filter((p) => /^\/writing\/[^/]+\/$/.test(p.path));
const find = (path) => pages.find((p) => p.path === path);
const metaContent = (page, key) =>
  page.tags.filter((t) => t.name === 'meta' && (t.attrs.name === key || t.attrs.property === key)).map((t) => t.attrs.content);
const linkHref = (page, rel) => page.tags.filter((t) => t.name === 'link' && t.attrs.rel === rel).map((t) => t.attrs.href);
const isExternal = (url) => /^(https?:)?\/\//i.test(url) && new URL(url, site.url).host !== HOST;
const articleBodyOf = (page) => page.html.match(/<article\b[^>]*>[\s\S]*?<\/header>([\s\S]*?)<\/article>/)?.[1] ?? '';
/**
 * What the build adds to a piece isn't part of its words: text only screen readers
 * hear, such as "(opens in a new tab)", the numbers where notes are cited, and the
 * "Sources" cell that repeats a table row's notes (the full list is checked).
 */
const withoutAdditions = (html) =>
  html
    .replace(/<(td|th)\b[^>]*class="row-sources"[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<sup class="note-ref">[\s\S]*?<\/sup>/g, '')
    .replace(/<span class="vh">[\s\S]*?<\/span>/g, '');
/** The Money, Moved issues, oldest first, as listed on /money-moved/. */
const issuePaths = tagsOf(find('/money-moved/').html.match(/<ol class="entries">([\s\S]*?)<\/ol>/)?.[1] ?? '')
  .filter((t) => t.name === 'a')
  .map((t) => new URL(t.attrs.href, `${site.url}/money-moved/`).pathname);

// 2. Nothing loads from another host.
await check('2. Offline: no resource from another host (src, stylesheets, fonts, url(), @import)', async (out) => {
  const RESOURCE_ATTRS = ['src', 'srcset', 'href', 'data', 'poster', 'action', 'formaction', 'background'];
  for (const page of pages) {
    for (const tag of page.tags) {
      if (tag.name === 'a' || tag.name === 'meta') continue;
      if (tag.name === 'link' && /^(canonical|alternate|me|author|license)$/.test(tag.attrs.rel)) continue;
      for (const attr of RESOURCE_ATTRS) {
        const value = tag.attrs[attr];
        if (!value) continue;
        for (const url of attr === 'srcset' ? value.split(',').map((s) => s.trim().split(/\s+/)[0]) : [value]) {
          if (isExternal(url)) out.problems.push(`${page.path}: <${tag.name} ${attr}="${url}">`);
        }
      }
      if (tag.attrs.style && /url\(|@import/i.test(tag.attrs.style)) out.problems.push(`${page.path}: inline style loads a resource`);
    }
    for (const style of page.html.match(/<style[\s\S]*?<\/style>/g) ?? []) {
      out.problems.push(`${page.path}: inline <style> block (${style.slice(0, 40)}...)`);
    }
    if (!page.tags.some((t) => t.name === 'meta' && t.attrs['http-equiv'] === 'Content-Security-Policy' && /default-src 'self'/.test(t.attrs.content))) {
      out.problems.push(`${page.path}: no Content-Security-Policy limiting resources to this site`);
    }
  }
  for (const [file, css] of text) {
    if (!file.endsWith('.css')) continue;
    for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)|@import\s+(?:url\()?\s*['"]?([^'")\s;]+)/g)) {
      const url = m[1] ?? m[2];
      if (m[2] || isExternal(url)) out.problems.push(`${relative(DIST, file)}: ${m[0]}`);
    }
  }
  out.notes.push(`${pages.length} pages and their stylesheets load only files from this site`);
});

// 3. No JavaScript.
await check('3. No JavaScript: no scripts, no event handlers, plain links for navigation', async (out) => {
  for (const page of pages) {
    for (const tag of page.tags) {
      if (tag.name === 'script' && (tag.attrs.type !== 'application/ld+json' || tag.attrs.src)) {
        out.problems.push(`${page.path}: <script${tag.attrs.src ? ` src="${tag.attrs.src}"` : ''}>`);
      }
      for (const attr of Object.keys(tag.attrs)) {
        if (/^on/.test(attr)) out.problems.push(`${page.path}: ${attr}= on <${tag.name}>`);
      }
      if (/^\s*javascript:/i.test(tag.attrs.href ?? '')) out.problems.push(`${page.path}: javascript: link`);
      // One page has a form: the seller check, which a function on the host answers (check 23).
      if (['button', 'form', 'input', 'select', 'textarea'].includes(tag.name) && page.path !== TOOL_PATH) out.problems.push(`${page.path}: <${tag.name}> needs JS or a backend`);
    }
    const nav = page.html.match(/<nav aria-label="Main">([\s\S]*?)<\/nav>/)?.[1] ?? '';
    for (const path of ['/writing/', '/trackers/', '/answers/', '/projects/', '/about/', '/contact/']) {
      if (!tagsOf(nav).some((t) => t.name === 'a' && t.attrs.href && fileForUrl(new URL(t.attrs.href, site.url + page.path))?.endsWith(join(path, 'index.html')))) {
        out.problems.push(`${page.path}: main navigation has no working link to ${path}`);
      }
    }
  }
  out.notes.push('the only <script> elements are JSON-LD data blocks, which never run');
});

// 4. Head tags and headings.
await check('4. Unique title and description, canonical URL, Open Graph tags, one h1 on every page', async (out) => {
  const seen = { title: new Map(), description: new Map(), canonical: new Map() };
  for (const page of pages) {
    const titles = page.html.match(/<title>([\s\S]*?)<\/title>/g) ?? [];
    const title = textOf(titles[0] ?? '');
    const descriptions = metaContent(page, 'description');
    const canonicals = linkHref(page, 'canonical');
    const expected = site.url + page.path;
    if (titles.length !== 1 || !title) out.problems.push(`${page.path}: ${titles.length} <title> elements`);
    if (descriptions.length !== 1 || !descriptions[0]?.trim()) out.problems.push(`${page.path}: needs one meta description`);
    if (canonicals.length !== 1 || canonicals[0] !== expected) out.problems.push(`${page.path}: canonical is ${canonicals.join(', ') || 'missing'}, expected ${expected}`);
    for (const key of ['og:title', 'og:description', 'og:url', 'og:type', 'og:image', 'og:image:alt', 'twitter:card']) {
      if (metaContent(page, key).filter(Boolean).length !== 1) out.problems.push(`${page.path}: ${key} missing or repeated`);
    }
    if (metaContent(page, 'og:url')[0] !== expected) out.problems.push(`${page.path}: og:url differs from the canonical URL`);
    const h1 = page.tags.filter((t) => t.name === 'h1').length;
    if (h1 !== 1) out.problems.push(`${page.path}: ${h1} h1 elements`);
    for (const [key, value] of [['title', title], ['description', descriptions[0]], ['canonical', canonicals[0]]]) {
      if (seen[key].has(value)) out.problems.push(`${page.path}: same ${key} as ${seen[key].get(value)}`);
      seen[key].set(value, page.path);
    }
  }
  out.notes.push(`${pages.length} pages checked`);
});

// 5. Structured data.
await check('5. JSON-LD parses and has the required fields (Home, About, every piece, tracker and answer)', async (out) => {
  const nodesOf = (page) =>
    [...page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
      try {
        const data = JSON.parse(m[1]);
        return data['@graph'] ?? [data];
      } catch (error) {
        out.problems.push(`${page.path}: JSON-LD doesn't parse: ${error.message}`);
        return [];
      }
    });
  const need = (page, node, fields) => {
    for (const f of fields) {
      const v = node[f];
      if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) out.problems.push(`${page.path}: ${node['@type']} has no ${f}`);
    }
  };
  const headshot = existsSync(join(ROOT, 'static', 'andrii-barabash.jpg'));
  const person = (page) => {
    const node = nodesOf(page).find((n) => n['@type'] === 'Person');
    if (!node) return out.problems.push(`${page.path}: no Person`);
    need(page, node, ['name', 'jobTitle', 'description', 'url', 'sameAs', 'knowsAbout', 'alumniOf']);
    for (const s of site.social) if (!node.sameAs?.includes(s.url)) out.problems.push(`${page.path}: Person.sameAs lacks ${s.name}`);
    if (!node.image) (headshot ? out.problems : out.warnings).push(`${page.path}: Person has no image${headshot ? '' : ' yet; it is added once static/andrii-barabash.jpg exists'}`);
  };
  const home = find('/');
  person(home);
  const website = nodesOf(home).find((n) => n['@type'] === 'WebSite');
  if (website) need(home, website, ['name', 'url']);
  else out.problems.push('/: no WebSite');
  person(find('/about/'));
  for (const page of pieces) {
    const post = nodesOf(page).find((n) => n['@type'] === 'BlogPosting' || n['@type'] === 'Article');
    if (!post) {
      out.problems.push(`${page.path}: no BlogPosting`);
      continue;
    }
    need(page, post, ['headline', 'datePublished', 'author', 'url']);
    if (post.url !== site.url + page.path) out.problems.push(`${page.path}: BlogPosting.url is ${post.url}`);
    if (!/^\d{4}-\d{2}-\d{2}/.test(post.datePublished ?? '')) out.problems.push(`${page.path}: datePublished isn't a date`);
    if (!post.author?.name) out.problems.push(`${page.path}: BlogPosting.author has no name`);
  }
  // A tracker is a Dataset whose download is its CSV.
  const trackers = pages.filter((p) => /^\/trackers\/[^/]+\/$/.test(p.path));
  for (const page of trackers) {
    const data = nodesOf(page).find((n) => n['@type'] === 'Dataset');
    if (!data) {
      out.problems.push(`${page.path}: no Dataset`);
      continue;
    }
    need(page, data, ['name', 'description', 'url', 'creator', 'dateModified', 'distribution']);
    if (data.url !== site.url + page.path) out.problems.push(`${page.path}: Dataset.url is ${data.url}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.dateModified ?? '')) out.problems.push(`${page.path}: dateModified isn't a date`);
    for (const d of data.distribution ?? []) {
      const file = d.contentUrl?.startsWith(site.url) && fileForUrl(new URL(d.contentUrl));
      if (d.encodingFormat !== 'text/csv' || !file) out.problems.push(`${page.path}: distribution ${d.contentUrl} isn't a CSV on this site`);
    }
  }
  // An answer is an Article dated by its last check.
  const answers = pages.filter((p) => /^\/answers\/[^/]+\/$/.test(p.path));
  for (const page of answers) {
    const article = nodesOf(page).find((n) => n['@type'] === 'Article');
    if (!article) {
      out.problems.push(`${page.path}: no Article`);
      continue;
    }
    need(page, article, ['headline', 'datePublished', 'dateModified', 'author', 'url']);
    if (article.url !== site.url + page.path) out.problems.push(`${page.path}: Article.url is ${article.url}`);
    for (const f of ['datePublished', 'dateModified']) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(article[f] ?? '')) out.problems.push(`${page.path}: ${f} isn't a date`);
    }
  }
  out.notes.push(`Home, About, ${pieces.length} pieces, ${trackers.length} tracker(s) and ${answers.length} answers checked`);
});

// 6. Sitemap, feeds and the other files.
await check('6. Sitemap lists every page; feeds are valid with full text; robots.txt, llms.txt, the vCard and the IndexNow key exist', async (out) => {
  const read = (name) => {
    const body = text.get(join(DIST, name));
    if (body === undefined) out.problems.push(`${name} is missing`);
    return body ?? '';
  };

  const sitemap = read('sitemap.xml');
  for (const p of xmlProblems(sitemap)) out.problems.push(`sitemap.xml: ${p}`);
  const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1])));
  const indexable = pages.filter((p) => !metaContent(p, 'robots').some((c) => /noindex/.test(c)));
  for (const p of indexable) if (!listed.has(site.url + p.path)) out.problems.push(`sitemap.xml doesn't list ${p.path}`);
  for (const url of listed) if (!indexable.some((p) => site.url + p.path === url)) out.problems.push(`sitemap.xml lists ${url}, which isn't an indexable page`);

  for (const [name, expected] of [
    ['feed.xml', new Set(pieces.map((p) => p.path))],
    ['money-moved/feed.xml', new Set(issuePaths)],
  ]) {
    const feed = read(name);
    for (const p of xmlProblems(feed)) out.problems.push(`${name}: ${p}`);
    if (!/<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom"/.test(feed)) out.problems.push(`${name}: not an Atom feed`);
    for (const el of ['<id>', '<title>', '<updated>', '<author>', 'rel="self"']) {
      if (!feed.split('<entry>')[0].includes(el)) out.problems.push(`${name}: feed has no ${el}`);
    }
    const entries = [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
    const got = new Set();
    for (const entry of entries) {
      const path = new URL(decode(entry.match(/<link rel="alternate"[^>]*href="([^"]+)"/)?.[1] ?? '/'), site.url).pathname;
      got.add(path);
      for (const el of ['<id>', '<title>', '<updated>', '<published>']) if (!entry.includes(el)) out.problems.push(`${name}: entry ${path} has no ${el}`);
      const page = find(path);
      if (!page) continue;
      const content = decode(entry.match(/<content type="html">([\s\S]*?)<\/content>/)?.[1] ?? '');
      const full = textOf(withoutAdditions(articleBodyOf(page)));
      if (!textOf(withoutAdditions(content)).startsWith(full) || full.length < 500) out.problems.push(`${name}: entry ${path} doesn't carry the page's full text`);
      for (const img of tagsOf(content).filter((t) => t.name === 'img')) {
        if (!img.attrs.alt?.trim()) out.problems.push(`${name}: image without alt text in ${path}`);
      }
    }
    for (const p of expected) if (!got.has(p)) out.problems.push(`${name} has no entry for ${p}`);
    for (const p of got) if (!expected.has(p)) out.problems.push(`${name} has an extra entry for ${p}`);
    out.notes.push(`${name}: ${entries.length} entries, full text`);
  }

  const robots = read('robots.txt');
  if (!/^User-agent: \*$/m.test(robots) || /^Disallow:\s*\/\s*$/m.test(robots)) out.problems.push('robots.txt must allow everything');
  if (!robots.includes(`Sitemap: ${site.url}/sitemap.xml`)) out.problems.push('robots.txt has no Sitemap line');

  const llms = read('llms.txt');
  if (!llms.startsWith(`# ${site.name}\n`)) out.problems.push('llms.txt must start with "# <name>"');
  for (const path of ['/about/', '/writing/', '/money-moved/', '/contact/']) {
    if (!llms.includes(`(${site.url}${path})`)) out.problems.push(`llms.txt has no link to ${path}`);
  }

  const vcf = read('andrii-barabash.vcf');
  for (const line of ['BEGIN:VCARD', 'FN:', 'TITLE:', 'EMAIL', 'URL:', 'END:VCARD']) {
    if (!vcf.includes(line)) out.problems.push(`vCard has no ${line}`);
  }
  for (const line of ['TEL', 'ADR', 'BDAY', 'LABEL', 'GEO']) {
    if (new RegExp(`^${line}[;:]`, 'm').test(vcf)) out.problems.push(`vCard has a ${line} line`);
  }

  // The IndexNow key (scripts/indexnow.mjs): one <key>.txt at the root whose
  // content is the key: 8 to 128 letters, digits or dashes.
  const keyFiles = files.filter((f) => dirname(f) === DIST && f.endsWith('.txt') && !['robots.txt', 'llms.txt'].includes(basename(f)));
  if (keyFiles.length !== 1) {
    out.problems.push(`expected one IndexNow key file (<key>.txt) at the root, found ${keyFiles.length}`);
  } else {
    const name = basename(keyFiles[0]);
    const key = name.slice(0, -'.txt'.length);
    if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) out.problems.push(`${name}: not a valid IndexNow key name`);
    else if (text.get(keyFiles[0]).trim() !== key) out.problems.push(`${name}: its content must be the key in its name`);
    else out.notes.push(`IndexNow key file: /${name}`);
  }
});

// 7. Accessibility basics that can be read from the files.
await check('7. Alt text on every image, AA color contrast, keyboard access', async (out) => {
  for (const page of pages) {
    for (const img of page.tags.filter((t) => t.name === 'img')) {
      if (!img.attrs.alt?.trim()) out.problems.push(`${page.path}: <img src="${img.attrs.src}"> has no alt text`);
    }
    const focusable = page.tags.filter(
      (t) => (t.name === 'a' && t.attrs.href) || ['button', 'input', 'select', 'textarea'].includes(t.name) || t.attrs.tabindex !== undefined,
    );
    const first = focusable.find((t) => t.index > page.html.indexOf('<body'));
    if (!(first?.name === 'a' && first.attrs.href === '#main')) out.problems.push(`${page.path}: the first link isn't the skip link to #main`);
    if (!page.tags.some((t) => t.name === 'main' && t.attrs.id === 'main')) out.problems.push(`${page.path}: no <main id="main">`);
    for (const t of page.tags) {
      if (Number(t.attrs.tabindex) > 0) out.problems.push(`${page.path}: tabindex="${t.attrs.tabindex}" changes the tab order`);
      if (t.name === 'a' && !('href' in t.attrs)) out.problems.push(`${page.path}: <a> without href can't be reached by keyboard`);
    }
  }

  const css = text.get(join(DIST, 'css', 'site.css'));
  const color = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  const pairs = [
    ['ink', 4.5, 'body text'],
    ['gray', 4.5, 'dates, labels and the footer'],
    ['blue', 4.5, 'links'],
    ['red', 3, 'the home headline, large text only'],
  ];
  for (const [name, min, use] of pairs) {
    const ratio = contrast(color(name), color('bg'));
    const line = `--${name} on --bg: ${ratio.toFixed(2)}:1 (${use}, needs ${min}:1)`;
    if (ratio < min) out.problems.push(line);
    else out.notes.push(line);
  }
  // Red passes only as large text, so it may appear only on the large home headline.
  const screenCss = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media print[\s\S]*$/, '');
  for (const rule of screenCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (rule[2].includes('var(--red)') && rule[1].trim() !== '.op-red') out.problems.push(`red text outside the headline: ${rule[1].trim()}`);
  }
  if (!/:focus-visible\s*\{[^}]*outline:\s*\d/.test(css)) out.problems.push('no visible focus outline');
  if (/outline:\s*(none|0)\b/.test(css)) out.problems.push('an outline is turned off');
  if (!/\.skip:focus\s*\{[^}]*top:\s*0?\.?\d/.test(css)) out.problems.push('the skip link never comes into view on focus');
  out.notes.push('keyboard: skip link first on every page, no tab-order changes, every link has an href, focus outline is visible');
});

// 8. Internal links.
await check('8. No broken internal links (pages, assets, fragments, feeds, sitemap, llms.txt)', async (out) => {
  const idsCache = new Map();
  const idsOf = (file) => {
    if (!idsCache.has(file)) idsCache.set(file, new Set(tagsOf(text.get(file)).map((t) => t.attrs.id).filter(Boolean)));
    return idsCache.get(file);
  };
  let count = 0;
  const test = (from, raw, base) => {
    if (!raw || /^(mailto|tel|data):/i.test(raw)) return;
    const url = new URL(raw, base);
    if (url.host !== HOST || !/^https?:$/.test(url.protocol)) return;
    count += 1;
    const file = fileForUrl(url);
    if (!file) {
      const dir = join(DIST, decodeURIComponent(url.pathname));
      const hint = existsSync(join(dir, 'index.html')) ? ' (add the trailing slash)' : '';
      return out.problems.push(`${from}: ${raw} is broken${hint}`);
    }
    if (url.hash && file.endsWith('.html') && !idsOf(file).has(decodeURIComponent(url.hash.slice(1)))) {
      out.problems.push(`${from}: ${raw} points to a missing #${url.hash.slice(1)}`);
    }
  };
  for (const page of pages) {
    const base = site.url + page.path;
    for (const t of page.tags) {
      if (t.name === 'a' || t.name === 'link') test(page.path, t.attrs.href, base);
      if (['img', 'source', 'script'].includes(t.name)) test(page.path, t.attrs.src, base);
      if (t.name === 'meta' && /^(og:image|og:url)$/.test(t.attrs.property)) test(page.path, t.attrs.content, base);
    }
  }
  for (const name of ['feed.xml', 'money-moved/feed.xml', 'sitemap.xml']) {
    const xml = text.get(join(DIST, name)) ?? '';
    const decoded = decode(xml);
    for (const m of decoded.matchAll(/(?:href|src)="([^"]+)"|<(?:loc|id|uri)>([^<]+)</g)) test(name, m[1] ?? m[2], site.url + '/');
  }
  for (const name of ['llms.txt', 'robots.txt']) {
    for (const m of (text.get(join(DIST, name)) ?? '').matchAll(/https?:\/\/[^\s)]+/g)) test(name, m[0], site.url + '/');
  }
  out.notes.push(`${count} links to this site checked`);
});

// 9. Footer disclosure.
await check('9. The footer disclosure is on every page', async (out) => {
  for (const page of pages) {
    const footer = page.html.match(/<footer class="site-footer">([\s\S]*?)<\/footer>/)?.[1];
    // The footer holds its links and the disclosure, nothing else.
    const said = textOf((footer ?? '').replace(/<nav\b[\s\S]*?<\/nav>/, ''));
    if (said !== site.disclosure) out.problems.push(`${page.path}: footer disclosure missing or changed`);
  }
  out.notes.push(`"${site.disclosure}"`);
});

// 10. Nothing unfinished.
await check('10. No TODO(Andrii) in dist/', async (out) => {
  for (const [file, body] of text) {
    body.split('\n').forEach((line, n) => {
      if (line.includes('TODO(Andrii)')) out.problems.push(`${relative(DIST, file)}:${n + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
});

// 11. Words and numbers that must never appear.
await check('11. No "open to work", "applying" or phone numbers in dist/', async (out) => {
  const PATTERNS = [
    [/open\s+to\s+work/i, '"open to work"'],
    [/\bapplying\b/i, '"applying"'],
    [/\btel:/i, 'a tel: link'],
    [/(?<![\w./-])(?:\+?1[ .-]?)?\(?[2-9]\d{2}\)?[ .-]\d{3}[ .-]\d{4}(?![\w-])/, 'a US phone number'],
    [/(?<![\w./-])\+\d{1,3}[ .-]\(?\d{1,4}\)?[ .-]\d{2,4}[ .-]\d{2,4}(?:[ .-]\d{2,4})?(?![\w-])/, 'an international phone number'],
  ];
  for (const [file, body] of text) {
    const plain = file.endsWith('.html') ? textOf(body) : decode(body);
    for (const [re, what] of PATTERNS) {
      const m = plain.match(re) ?? body.match(re);
      if (m) out.problems.push(`${relative(DIST, file)}: ${what}: "${m[0]}"`);
    }
  }
});

// 12. Page weight and Lighthouse.
const FONT_USE = [
  // [file, why a page downloads it]
  ['IBMPlexSans-Regular-Latin1.woff2', () => true],
  ['IBMPlexSansCondensed-SemiBold-Latin1.woff2', (html) => /<h[1-3]\b|class="site-name"/.test(html)],
  ['IBMPlexMono-Regular-Latin1.woff2', (html) => /class="[^"]*\b(label|email-address)\b|<(code|pre|kbd|samp)\b/.test(html)],
  ['IBMPlexSans-SemiBold-Latin1.woff2', (html) => /<(strong|b|h[4-6]|th)\b/.test(html)],
];

function weightOf(page) {
  const body = page.html.slice(page.html.indexOf('<body'));
  const preloaded = linkHref(page, 'preload').map((h) => h.split('/').pop());
  const fonts = FONT_USE.filter(([file, used]) => used(body) || preloaded.includes(file)).map(([file]) => file);
  const css = linkHref(page, 'stylesheet').map((h) => text.get(fileForUrl(new URL(h, site.url + page.path))));
  const fontBytes = fonts.reduce((sum, f) => sum + fontSizes.get(f), 0);
  const raw = Buffer.byteLength(page.html) + css.reduce((s, c) => s + Buffer.byteLength(c), 0) + fontBytes;
  const transfer = gzipSync(page.html).length + css.reduce((s, c) => s + gzipSync(c).length, 0) + fontBytes;
  return { raw, transfer, fonts: fonts.length };
}

const fontSizes = new Map(await Promise.all(FONT_USE.map(async ([f]) => [f, (await readFile(join(DIST, 'fonts', f))).length])));

// The spec's acceptance pages: Home, About and one writing page. The writing
// page is the newest Money, Moved issue, the heaviest kind of page on the site.
const ACCEPTANCE = ['/', '/about/', issuePaths.at(-1)];

await check(`12. Page weight under ${kb(WEIGHT_LIMIT)} (images excluded) and Lighthouse ${LIGHTHOUSE_MIN}+ on Home, About and the newest issue`, async (out) => {
  const rows = pages.map((page) => ({ path: page.path, ...weightOf(page) })).sort((a, b) => b.transfer - a.transfer);
  for (const row of rows) {
    const line = `${row.path}: ${kb(row.transfer)} transferred (${kb(row.raw)} uncompressed, ${row.fonts} font files)`;
    if (row.transfer <= WEIGHT_LIMIT) continue;
    if (ACCEPTANCE.includes(row.path)) out.problems.push(line);
    else out.warnings.push(line);
  }
  for (const path of ACCEPTANCE) {
    const row = rows.find((r) => r.path === path);
    if (row.transfer <= WEIGHT_LIMIT) out.notes.push(`${path}: ${kb(row.transfer)} transferred (${kb(row.raw)} uncompressed, ${row.fonts} font files)`);
  }
  out.notes.push('transferred = HTML and CSS gzipped (static hosts compress them) + WOFF2 fonts the page uses');

  if (args.has('--skip-lighthouse')) return out.warnings.push('Lighthouse skipped (--skip-lighthouse)');
  // Lighthouse runs in a child process while this process serves dist/, so it must not block.
  const tmp = await mkdtemp(join(tmpdir(), 'site-lighthouse-'));
  const server = await serve(DIST, 0);
  const local = `http://localhost:${server.address().port}`;
  try {
    for (const path of ACCEPTANCE) {
      const report = join(tmp, 'report.json');
      await promisify(execFile)('npx', [
        '--yes',
        LIGHTHOUSE,
        local + path,
        '--quiet',
        '--output=json',
        `--output-path=${report}`,
        '--only-categories=performance,accessibility,best-practices,seo',
        '--chrome-flags=--headless=new',
      ]).catch((error) => {
        throw new Error(`Lighthouse failed on ${path}: ${String(error.stderr || error.message).trim().split('\n').at(-1)}`);
      });
      const { categories, audits } = JSON.parse(await readFile(report, 'utf8'));
      const scores = Object.values(categories).map((c) => `${c.title} ${Math.round(c.score * 100)}`);
      const low = Object.values(categories).filter((c) => Math.round(c.score * 100) < LIGHTHOUSE_MIN);
      (low.length ? out.problems : out.notes).push(`Lighthouse ${path}: ${scores.join(', ')}`);
      for (const c of low) {
        const failing = c.auditRefs.filter((r) => r.weight > 0 && audits[r.id].score !== null && audits[r.id].score < 1);
        for (const r of failing) out.problems.push(`    ${c.title}: ${audits[r.id].title}`);
      }
    }
  } finally {
    server.close();
    await rm(tmp, { recursive: true, force: true });
  }
});

// 13. Word for word.
await check('13. Archived writing and the bio match their content files word for word; sources are kept', async (out) => {
  const root = join(ROOT, 'content', 'writing');
  for (const dir of (await readdir(root)).sort()) {
    const { data, body } = await readFrontMatter(join(root, dir, 'index.md'));
    const page = find(`/writing/${dir.replace(/^\d{4}-\d{2}-\d{2}-/, '')}/`);
    if (!page) {
      out.problems.push(`content/writing/${dir} has no page`);
      continue;
    }
    const source = markdownWords(body);
    const article = articleBodyOf(page);
    const rendered = wordsOf(textOf(withoutAdditions(article.replace(/<section aria-labelledby="sources">[\s\S]*$/, ''))));
    const at = source.findIndex((w, i) => w !== rendered[i]);
    if (at !== -1 || source.length !== rendered.length) {
      const i = at === -1 ? Math.min(source.length, rendered.length) : at;
      out.problems.push(
        `${page.path}: differs at word ${i + 1}: source "${source.slice(i, i + 6).join(' ')}", page "${rendered.slice(i, i + 6).join(' ')}"`,
      );
    }
    const sources = article.match(/<section aria-labelledby="sources">([\s\S]*?)<\/section>/)?.[1] ?? '';
    for (const s of data.sources ?? []) {
      const url = s.slice(s.lastIndexOf(': http') + 2);
      if (!decode(sources).includes(`href="${url}"`)) out.problems.push(`${page.path}: source missing: ${s}`);
    }
    if (data.type === 'post' && !data.sources?.length) out.problems.push(`${page.path}: a post needs a sources list`);
    if (!data.sources?.length && sources) out.problems.push(`${page.path}: a Sources section with no sources list`);
  }
  const about = wordsOf(textOf(withoutAdditions(find('/about/').html)));
  const bioWords = markdownWords(bio);
  const joined = ` ${about.join(' ')} `;
  if (!joined.includes(` ${bioWords.join(' ')} `)) out.problems.push('/about/: the bio differs from content/site.md');
  out.notes.push(`${pieces.length} pieces and the bio compared word by word with content/`);
});

// 14. Links to other sites open in a new tab (Andrii's rule, 2026-12-06).
await check('14. Links to other sites open in a new tab and say so to screen readers', async (out) => {
  const own = HOST.replace(/^www\./, '');
  let count = 0;
  for (const page of pages) {
    for (const m of page.html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
      const { attrs } = tagsOf(`<a${m[1]}>`)[0];
      const href = attrs.href ?? '';
      const other = /^https?:\/\//i.test(href) && new URL(href).host.replace(/^www\./, '') !== own;
      if (!other) {
        if (attrs.target) out.problems.push(`${page.path}: a link to this site opens in a new tab: ${href}`);
        continue;
      }
      count += 1;
      if (attrs.target !== '_blank') out.problems.push(`${page.path}: ${href} doesn't open in a new tab`);
      if (!(attrs.rel ?? '').split(/\s+/).includes('noopener')) out.problems.push(`${page.path}: ${href} has no rel="noopener"`);
      if (!m[2].includes('<span class="vh"> (opens in a new tab)</span>')) out.problems.push(`${page.path}: ${href} doesn't tell screen readers it opens a new tab`);
    }
  }
  out.notes.push(`${count} links to other sites, all opening in a new tab`);
});

// 15. Trackers are re-checked every month.
const TRACKER_MAX_AGE = 35; // days since the last check before check 15 fails
const TRACKER_DUE_SOON = 28; // days after which it warns that the check is due
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-11" -> "Dec 11, 2026", the way the pages write dates. */
const dateText = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
};
const dayMs = 86_400_000;
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / dayMs);
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * dayMs).toISOString().slice(0, 10);
/** Today in New York, where the checks are dated, unless --today=YYYY-MM-DD says otherwise. */
const TODAY =
  [...args].find((a) => a.startsWith('--today='))?.slice('--today='.length) ??
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const trackerPages = pages.filter((p) => /^\/trackers\/[^/]+\/$/.test(p.path));
/** The date a page shows as "Last checked". */
const lastCheckedOf = (html) => html.match(/Last checked <time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1];

await check(`15. Every tracker was last checked within ${TRACKER_MAX_AGE} days and shows that date the same everywhere`, async (out) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(TODAY) || Number.isNaN(Date.parse(TODAY))) throw new Error(`--today=${TODAY} isn't a date`);
  const index = find('/trackers/');
  const llms = text.get(join(DIST, 'llms.txt')) ?? '';
  if (!trackerPages.length) out.problems.push('no tracker pages');
  for (const page of trackerPages) {
    const checked = lastCheckedOf(page.html);
    if (!checked) {
      out.problems.push(`${page.path}: no "Last checked" date at the top`);
      continue;
    }
    const age = daysBetween(checked, TODAY);
    const due = addDays(checked, TRACKER_MAX_AGE);
    if (age < 0) {
      out.problems.push(`${page.path}: last checked ${dateText(checked)}, after today (${dateText(TODAY)})`);
    } else if (age > TRACKER_MAX_AGE) {
      const line = `${page.path}: last checked ${dateText(checked)}, ${age} days ago; re-check it against its sources and set last_checked`;
      (args.has('--deploy') ? out.warnings : out.problems).push(line);
    } else if (age >= TRACKER_DUE_SOON) {
      out.warnings.push(`${page.path}: the monthly check is due by ${dateText(due)}`);
    }
    // The same date on /trackers/ and in llms.txt.
    const slug = page.path.split('/')[2];
    const entry = index.html.match(new RegExp(`<li><a href="[^"]*${slug}/">[\\s\\S]*?</li>`))?.[0] ?? '';
    if (lastCheckedOf(entry) !== checked) out.problems.push(`/trackers/: the entry for ${page.path} doesn't show last checked ${dateText(checked)}`);
    const line = llms.split('\n').find((l) => l.includes(`](${site.url}${page.path})`)) ?? '';
    if (!line.includes(`last checked ${dateText(checked)}`)) out.problems.push(`llms.txt: the line for ${page.path} doesn't say last checked ${dateText(checked)}`);
    out.notes.push(`${page.path}: last checked ${dateText(checked)}, due by ${dateText(due)}`);
  }
});

// 16. Each tracker's CSV and Dataset say what its page says.
/** A cell's text as a reader sees it, without what the build adds (note numbers, screen-reader text). */
const cellText = (html) => decode(withoutAdditions(html).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();

/** RFC 4180: fields in double quotes, quotes doubled, rows ending in CRLF. */
function parseCsv(csv) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const c = csv[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (csv[i + 1] === '"') {
        field += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || (c === '\r' && csv[i + 1] === '\n')) {
      if (c === '\r') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}

/**
 * The tables on a tracker page, read back from the HTML: each row's group (the
 * heading above its table), the bold name in its first cell and the scope in
 * brackets after it, its other cells, and the links in its Sources cell.
 */
function trackerTables(html) {
  const tables = [];
  let group = '';
  for (const m of html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>|<table\b[^>]*>([\s\S]*?)<\/table>/g)) {
    if (m[1] !== undefined) {
      group = cellText(m[1]);
      continue;
    }
    const head = [...(m[2].match(/<thead\b[\s\S]*?<\/thead>/)?.[0] ?? '').matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/g)]
      .filter((h) => !h[1].includes('class="row-sources"'))
      .map((h) => cellText(h[2]));
    const rows = [...(m[2].match(/<tbody\b[\s\S]*?<\/tbody>/)?.[0] ?? '').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => {
      const cells = [...r[1].matchAll(/<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/g)];
      const sourcesCell = cells.find((c) => c[2].includes('class="row-sources"'));
      const own = cells.filter((c) => c !== sourcesCell);
      const first = own[0]?.[3] ?? '';
      const named = first.match(/^<strong>([\s\S]*?)<\/strong>([\s\S]*)$/);
      return {
        group,
        product: cellText(named ? named[1] : first),
        scope: named ? cellText(named[2]).replace(/^\((.*)\)$/s, '$1') : '',
        cells: own.slice(1).map((c) => cellText(c[3])),
        sources: [...(sourcesCell?.[3] ?? '').matchAll(/href="([^"]+)"/g)].map((h) => decode(h[1])),
        // The latest "read December 26, 2026" in the row's sources.
        read: [...cellText(sourcesCell?.[3] ?? '').matchAll(/\bread ([A-Z][a-z]+ \d{1,2}, \d{4})/g)]
          .map((d) => new Date(`${d[1]} UTC`).toISOString().slice(0, 10))
          .sort()
          .at(-1),
      };
    });
    tables.push({ head, rows });
  }
  return tables;
}

const sameSet = (a, b) => a.length === b.length && new Set(a).size === new Set([...a, ...b]).size;

await check("16. Each tracker's CSV and Dataset match its page: columns, rows, cells, sources, date and license", async (out) => {
  for (const page of trackerPages) {
    const checked = lastCheckedOf(page.html);
    const tables = trackerTables(page.html);
    if (!tables.length) {
      out.problems.push(`${page.path}: no table`);
      continue;
    }
    const head = tables[0].head;
    for (const t of tables) if (t.head.join('|') !== head.join('|')) out.problems.push(`${page.path}: its tables have different columns`);
    const rows = tables.flatMap((t) => t.rows);

    // The Dataset in the page's JSON-LD.
    const nodes = [...page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
      try {
        const data = JSON.parse(m[1]);
        return data['@graph'] ?? [data];
      } catch {
        return []; // check 5 reports JSON that doesn't parse
      }
    });
    const data = nodes.find((n) => n['@type'] === 'Dataset');
    if (!data) {
      out.problems.push(`${page.path}: no Dataset`);
      continue;
    }
    const title = cellText(page.html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
    if (data.name !== title) out.problems.push(`${page.path}: Dataset.name "${data.name}" isn't the page title`);
    if (data.dateModified !== checked) out.problems.push(`${page.path}: Dataset.dateModified ${data.dateModified} isn't the last-checked date ${checked}`);
    if (JSON.stringify(data.variableMeasured) !== JSON.stringify(head.slice(1))) {
      out.problems.push(`${page.path}: Dataset.variableMeasured isn't the table's columns after the first`);
    }
    const notes = [...(page.html.match(/<ol class="notes">([\s\S]*?)<\/ol>/)?.[1] ?? '').matchAll(/href="([^"]+)"/g)]
      .map((h) => decode(h[1]))
      .filter(isExternal);
    if (!sameSet([...new Set(notes)], data.isBasedOn ?? [])) out.problems.push(`${page.path}: Dataset.isBasedOn isn't the list of sources on the page`);
    const license = page.html.match(/<p class="label">License:[^<]*<a\b[^>]*\bhref="([^"]+)"/)?.[1];
    if (!license) out.problems.push(`${page.path}: no license line`);
    else if (data.license !== decode(license)) out.problems.push(`${page.path}: Dataset.license ${data.license} isn't the license linked on the page`);

    // The CSV: the Dataset's download, linked from the page.
    const csvUrl = data.distribution?.[0]?.contentUrl ?? '';
    const csvFile = csvUrl.startsWith(site.url) ? fileForUrl(new URL(csvUrl)) : null;
    if (!csvFile) {
      out.problems.push(`${page.path}: the Dataset's CSV ${csvUrl} isn't on this site`);
      continue;
    }
    const linked = page.tags.some((t) => t.name === 'a' && 'download' in t.attrs && new URL(t.attrs.href, site.url + page.path).href === csvUrl);
    if (!linked) out.problems.push(`${page.path}: no download link to ${csvUrl}`);
    const [csvHead, ...csvRows] = parseCsv(text.get(csvFile) ?? '');
    const wantHead = ['Group', head[0], 'Scope', ...head.slice(1), 'Sources', 'Last checked'];
    if (JSON.stringify(csvHead) !== JSON.stringify(wantHead)) out.problems.push(`${pathOf(csvFile)}: the header isn't ${wantHead.join(', ')}`);
    if (csvRows.length !== rows.length) out.problems.push(`${pathOf(csvFile)}: ${csvRows.length} rows, the page has ${rows.length}`);
    rows.forEach((row, i) => {
      const csv = csvRows[i];
      if (!csv) return;
      const at = `${pathOf(csvFile)}, row ${i + 1} (${row.product})`;
      const want = [row.group, row.product, row.scope, ...row.cells];
      want.forEach((value, j) => {
        if (csv[j] !== value) out.problems.push(`${at}: ${wantHead[j]} differs from the page`);
      });
      const sources = csv[want.length]?.split(' ').filter(Boolean) ?? [];
      if (!sameSet(sources, [...new Set(row.sources)])) out.problems.push(`${at}: Sources differ from the row's notes on the page`);
      const rowChecked = row.read > checked ? row.read : checked;
      if (csv[want.length + 1] !== rowChecked) out.problems.push(`${at}: Last checked is ${csv[want.length + 1]}, the page says ${rowChecked}`);
      if (csv.length !== wantHead.length) out.problems.push(`${at}: ${csv.length} fields, the header has ${wantHead.length}`);
    });
    out.notes.push(`${page.path}: ${rows.length} rows and ${head.length} columns compared with the CSV and the Dataset`);
  }
});

// 17. Pages don't offer Andrii for talks, podcasts or interviews (Andrii's rule,
// 2026-12-11). He lifts this himself when he decides to.
await check('17. No page offers Andrii as a speaker or guest', async (out) => {
  const PATTERNS = [
    [/\bavailable\s+(?:to|for)\s+(?:speak|speaking|talks?|panels?|podcasts?|interviews?|keynotes?|events?|media|press|comment)\b/i, '"available to speak"'],
    [/\b(?:invite|book|hire)\s+(?:me|Andrii)\b/i, '"invite me"'],
    [/\bspeaking\s+(?:inquiries|enquiries|requests|engagements|opportunities)\b/i, '"speaking inquiries"'],
    [/\bopen\s+to\s+(?:speaking|talks?|panels?|podcasts?|interviews?|guest)\b/i, '"open to speaking"'],
    [/\b(?:I|Andrii)\s+(?:can|could|will|would|am happy to|'d be happy to|would love to)\s+(?:speak|talk|join|appear)\b/i, '"I can speak"'],
    [/\b(?:contact|email|reach|write to|ask)\s+(?:me|Andrii)\b[^.]{0,60}?\b(?:speak|speaking|talks?|panels?|podcasts?|interviews?|keynotes?)\b/i, '"contact me to speak"'],
    [/\b(?:me|Andrii)\s+(?:on|for|at)\s+(?:your|a)\s+(?:show|podcast|panel|event|conference|stage)\b/i, '"me on your podcast"'],
    [/\b(?:me|Andrii)\s+as\s+a\s+(?:guest|speaker|panelist|panellist)\b/i, '"me as a speaker"'],
  ];
  for (const [file, body] of text) {
    const plain = file.endsWith('.html') ? textOf(body) : decode(body);
    for (const [re, what] of PATTERNS) {
      const m = plain.match(re);
      if (m) out.problems.push(`${relative(DIST, file)}: ${what}: "${m[0]}"`);
    }
  }
  out.notes.push(`${text.size} files searched`);
});

// 18. Titles and descriptions fit in search results. Ahrefs' Site Audit
// (2026-12-11) flagged titles over 70 characters, descriptions over 160 and one
// of 84; 110 is this site's own floor. A page whose "<title> | <site name>" is
// too long sets `title_tag` by hand.
await check('18. Titles at most 70 characters; descriptions 110 to 160 (pages search engines index)', async (out) => {
  const TITLE_MAX = 70;
  const [DESCRIPTION_MIN, DESCRIPTION_MAX] = [110, 160];
  let counted = 0;
  for (const page of pages) {
    if (metaContent(page, 'robots').some((v) => /noindex/i.test(v ?? ''))) continue;
    counted += 1;
    const title = textOf(page.html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
    const description = (metaContent(page, 'description')[0] ?? '').trim();
    if (title.length > TITLE_MAX) out.problems.push(`${page.path}: title has ${title.length} characters, at most ${TITLE_MAX}: "${title}"`);
    if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
      out.problems.push(`${page.path}: description has ${description.length} characters, needs ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX}`);
    }
  }
  out.notes.push(`${counted} pages checked`);
});

/** /watch/ has data once it is a page search engines may index; until then it says "No data yet". */
const watchLive = Boolean(find('/watch/')) && !metaContent(find('/watch/'), 'robots').some((v) => /noindex/i.test(v ?? ''));

// 19. Nothing gets lost: each page is on its lists, and every page says where it sits.
await check('19. New lists every piece, tracker and answer, newest first; Writing, Answers, the footer and the menu lead to the rest', async (out) => {
  /** The links of an HTML fragment on `page`, as paths on this site. */
  const linksIn = (page, html) =>
    tagsOf(html)
      .filter((t) => t.name === 'a' && t.attrs.href && !isExternal(t.attrs.href))
      .map((t) => new URL(t.attrs.href, site.url + page.path).pathname);
  const mainOf = (page) => page.html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';

  // Every item in content/, with the day it came out.
  const frontMatter = async (section, dir) => (await readFrontMatter(join(ROOT, 'content', section, dir, 'index.md'))).data;
  const day = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : String(value));
  const items = [];
  const kinds = new Map();
  for (const dir of await readdir(join(ROOT, 'content', 'writing'))) {
    const { date, type } = await frontMatter('writing', dir);
    const path = `/writing/${dir.replace(/^\d{4}-\d{2}-\d{2}-/, '')}/`;
    items.push({ path, date: day(date) });
    kinds.set(path, type);
  }
  for (const dir of await readdir(join(ROOT, 'content', 'answers'))) {
    items.push({ path: `/answers/${dir}/`, date: day((await frontMatter('answers', dir)).published) });
  }

  const news = find('/new/');
  const entries = [...mainOf(news).matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => ({
    path: linksIn(news, m[1])[0],
    date: m[1].match(/<time datetime="([^"]+)">/)?.[1] ?? '',
  }));
  entries.forEach((e, i) => {
    if (i && e.date > entries[i - 1].date) out.problems.push(`/new/: ${e.path} (${e.date}) is listed after ${entries[i - 1].date}`);
  });
  for (const { path, date } of items) {
    if (!entries.some((e) => e.path === path && e.date === date)) out.problems.push(`/new/ doesn't list ${path} on ${date}`);
  }
  for (const { path } of trackerPages) if (!entries.some((e) => e.path === path)) out.problems.push(`/new/ doesn't list ${path}`);

  const home = linksIn(find('/'), mainOf(find('/')));
  for (const { path } of trackerPages) if (!home.includes(path)) out.problems.push(`the home page doesn't link to ${path}`);

  // Writing shows every piece except the older newsletter issues, which /money-moved/ lists.
  const writing = linksIn(find('/writing/'), mainOf(find('/writing/')));
  for (const [path, type] of kinds) {
    const listed = writing.includes(path) || (type === 'newsletter' && issuePaths.includes(path));
    if (!listed) out.problems.push(`/writing/ doesn't list ${path}`);
  }

  // Answers shows every answer under one topic.
  const answered = linksIn(find('/answers/'), mainOf(find('/answers/')));
  for (const { path } of items.filter((i) => i.path.startsWith('/answers/'))) {
    const times = answered.filter((p) => p === path).length;
    if (times !== 1) out.problems.push(`/answers/ lists ${path} ${times} times`);
  }

  for (const page of pages) {
    const footer = linksIn(page, page.html.match(/<nav class="footer-nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '');
    for (const path of ['/new/', '/writing/', '/money-moved/', '/trackers/', '/answers/', '/projects/', '/attacks/', '/about/', '/contact/']) {
      if (!footer.includes(path)) out.problems.push(`${page.path}: the footer has no link to ${path}`);
    }
    // The watch page is linked once it has data, and not before.
    if (footer.includes('/watch/') !== watchLive) out.problems.push(`${page.path}: the footer ${watchLive ? 'has no link' : 'links'} to /watch/${watchLive ? '' : ', which has no data yet'}`);
    const nav = page.html.match(/<nav aria-label="Main">([\s\S]*?)<\/nav>/)?.[1] ?? '';
    const marked = tagsOf(nav).filter((t) => t.attrs['aria-current']).length;
    const expected = ['/', '/new/', '/404.html'].includes(page.path) ? 0 : 1;
    if (marked !== expected) out.problems.push(`${page.path}: the menu marks ${marked} sections, expected ${expected}`);
  }
  out.notes.push(`${entries.length} entries on /new/: ${items.length} pieces and answers, ${trackerPages.length} trackers and their changes`);
});

// 20. Long pages open with their contents.
await check('20. Reports, trackers, attacks and projects open with links to each of their sections; no anchor is used twice', async (out) => {
  const long = pages.filter((p) => p.html.includes('<article class="report">') || p.path === '/attacks/' || /^\/projects\/[^/]+\/$/.test(p.path));
  let links = 0;
  for (const page of long) {
    const main = page.html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
    const nav = main.match(/<header class="article-header">[\s\S]*?(<nav class="label contents[\s\S]*?<\/nav>)\s*<\/header>/)?.[1];
    if (!nav) {
      out.problems.push(`${page.path}: no "On this page" links in its header`);
      continue;
    }
    const linked = [...nav.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    links += linked.length;
    // Every section, and every group of a table. An attack's anchor sits on its section, which the heading labels.
    // A table's sits on the block around the table and its title.
    for (const [, block, level, attrs, inner, after] of main.matchAll(/(<div class="table-block[^>]*>\s*)?<h([23])\b([^>]*)>([\s\S]*?)<\/h\2>(\s*<table)?/g)) {
      if (level === '3' && !after) continue;
      const own = `${block ?? ''}${attrs}`.match(/\sid="([^"]+)"/)?.[1];
      const labelled = own && main.match(new RegExp(`\\sid="([^"]+)" aria-labelledby="${own}"`))?.[1];
      if (!linked.includes(labelled ?? own)) out.problems.push(`${page.path}: "On this page" has no link to "${textOf(inner)}"`);
    }
  }
  for (const page of pages) {
    const ids = page.tags.map((t) => t.attrs.id).filter(Boolean);
    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) out.problems.push(`${page.path}: id "${id}" is used twice`);
  }
  out.notes.push(`${long.length} long pages, ${links} links to their sections`);
});

// 21. A table's title and column names stay in view while it scrolls.
await check('21. Every table sits in a block with its title and names its rows, so its labels stay in view; nothing stops them from sticking', async (out) => {
  const TITLE_LIMIT = 90; // characters that fit on one line where the title itself sticks (72em)
  let tables = 0;
  for (const page of pages) {
    const all = [...page.html.matchAll(/<table\b[\s\S]*?<\/table>/g)].map((m) => m[0]);
    tables += all.length;
    const blocks = [...page.html.matchAll(/<div class="table-block[^"]*"([^>]*)>\s*<h([23])\b[^>]*>([\s\S]*?)<\/h\2>((?:(?!<h[1-6]\b|<div\b)[\s\S])*?<table\b[\s\S]*?<\/table>)\s*<\/div>/g)];
    if (blocks.length !== all.length) out.problems.push(`${page.path}: ${all.length} tables, but ${blocks.length} in a block with a title`);
    for (const [, attrs, , heading, rest] of blocks) {
      const title = textOf(heading);
      if (!/\sdata-title="[^"]+"/.test(attrs)) out.problems.push(`${page.path}: the table "${title}" has no title to keep in view`);
      if (title.length > TITLE_LIMIT) out.problems.push(`${page.path}: the table title "${title}" has ${title.length} characters; over ${TITLE_LIMIT} it can be cut off`);
      if ((rest.match(/<table\b/g) ?? []).length !== 1) out.problems.push(`${page.path}: "${title}" has more than one table under it`);
      if (!/<thead\b[\s\S]*?<th\b/.test(rest)) out.problems.push(`${page.path}: the table "${title}" has no column names`);
      // A row with a blank first cell belongs to the named row above it.
      const rows = [...(rest.match(/<tbody\b[\s\S]*?<\/tbody>/)?.[0] ?? '').matchAll(/<tr\b([^>]*)>\s*<th\b[^>]*>([\s\S]*?)<\/th>/g)];
      if (!rows.length || rows.some(([, tr, first], i) => !/\sdata-name="[^"]+"/.test(tr) && (i === 0 || textOf(first)))) out.problems.push(`${page.path}: a row of "${title}" has no name to keep in view`);
    }
  }
  // Anything around a table that clips or scrolls would hold its labels in place.
  const css = (await readFile(join(DIST, 'css/site.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const around = ['html', 'body', 'main', '.wide main', 'article', '.report', '.report-wide', '.table-block', '.report table', '.table-block table'];
  for (const [, selectors, rules] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/(^|[;\s])overflow(-[xy])?\s*:/.test(rules)) continue;
    for (const selector of selectors.split(',').map((s) => s.trim())) {
      if (around.includes(selector)) out.problems.push(`site.css: "${selector}" sets overflow, which stops table labels from sticking`);
    }
  }
  out.notes.push(`${tables} tables`);
});

// 22. The watch page (/watch/) is made by code from data/watch.json, which
// scripts/watch.mjs writes, and from two lists kept by hand,
// data/watch-dates.json and data/watch-proposals.json. Nobody reads it line by
// line, so this check does: every line, every dated item and every proposal
// names its source and its dates, the counts of days are right for the day of
// the build, the timeline shows nothing the list under it doesn't back with a
// source, and the data file claims nothing it can't have read.
const WATCH_STALE_DAYS = 3; // days after which check 22 warns that the data file is old
const WATCH_TIMELINE_DAYS = 90; // the days the timeline covers
const WATCH_FILES = ['feed.xml', 'watch.json', 'watch.csv']; // made only once the page has data
const WATCH_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
const WATCH_PASSED_DAYS = 30; // how long a date that has passed stays on the page
await check('22. Watch page: every line, dated item and proposal has a source link and its dates; hand-kept dates are well formed; the data is not from the future and no read is later than it', async (out) => {
  const page = find('/watch/');
  if (!page) return out.problems.push('/watch/ is missing');
  const main = page.html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
  const items = (kind) => [...main.matchAll(new RegExp(`<li class="${kind}">([\\s\\S]*?)</li>`, 'g'))].map((m) => m[1]);
  const outside = (html) => tagsOf(html).filter((t) => t.name === 'a' && isExternal(t.attrs.href ?? '')).map((t) => t.attrs.href);
  const times = (html) => tagsOf(html).filter((t) => t.name === 'time').map((t) => t.attrs.datetime);
  const lines = items('watch-entry');
  const unread = items('watch-unread');
  // A dated item keeps its anchor: [id, html].
  const dated = (kind) => [...main.matchAll(new RegExp(`<li class="${kind}" id="date-([^"]+)">([\\s\\S]*?)</li>`, 'g'))].map((m) => [m[1], m[2]]);
  const coming = dated('watch-date');
  const passed = dated('watch-passed');
  const watched = items('watch-proposal');
  const marker = items('watch-today');
  const sinceRead = items('since-read-entry'); // a document that changed after a tracker read it
  const papers = items('watch-paper'); // a paper on arXiv a tracker cites, with its current version
  const papersUnread = items('watch-paper-unread');
  const ownTrackers = items('watch-own'); // one of his own trackers, with the day of its last check
  const known = lines.length + unread.length + coming.length + passed.length + watched.length + marker.length + sinceRead.length + papers.length + papersUnread.length + ownTrackers.length;
  if ((main.match(/<li\b/g) ?? []).length !== known) out.problems.push('/watch/: a list item is not a line, a document not read yet, a dated item, a proposal, a document changed since it was read, a paper, one of his trackers or the mark for the day of the build');
  for (const phrase of ["isn't legal or security advice", "I don't review it line by line", "the author's own words", 'kept by hand', 'the day this page was built']) {
    if (!textOf(main).includes(phrase)) out.problems.push(`/watch/: the page no longer says "${phrase}"`);
  }
  if (/<script\b/i.test(main)) out.problems.push('/watch/: the page has a script');

  // The two hand-kept lists: well formed, every item with a source link and the day it was read.
  if (!isRealDay(WATCH_DAY)) throw new Error(`--today=${WATCH_DAY} isn't a date`);
  const readList = async (name, checkList, empty) => {
    const path = join(ROOT, 'data', name);
    if (!existsSync(path)) return checkList(empty);
    try {
      return checkList(JSON.parse(await readFile(path, 'utf8')));
    } catch (error) {
      return { items: [], problems: [`data/${name}: ${error.message}`] };
    }
  };
  const handDates = await readList('watch-dates.json', checkDates, { dates: [] });
  const handProposals = await readList('watch-proposals.json', checkProposals, { proposals: [] });
  out.problems.push(...handDates.problems, ...handProposals.problems);
  for (const item of handDates.items) {
    for (const s of item.sources) if (s.read > WATCH_DAY) out.problems.push(`data/watch-dates.json: "${item.id}" says a source was read on ${s.read}, after today (${WATCH_DAY})`);
  }
  for (const p of handProposals.items) if (p.read > WATCH_DAY) out.problems.push(`data/watch-proposals.json: ${p.key} says it was read on ${p.read}, after today (${WATCH_DAY})`);

  // Dated items on the page: the date first, a count of days that is right for the day of the build, a source and the day it was read.
  const readDays = (html) => [...html.matchAll(/, read <time datetime="(\d{4}-\d{2}-\d{2})">/g)].map((m) => m[1]);
  const builtOn = new Set();
  const firstDay = new Map();
  for (const [kind, list] of [['coming', coming], ['passed', passed]]) {
    for (const [id, html] of list) {
      const name = `/watch/: the dated item "${id}"`;
      const days = [...(html.match(/<span class="date-day">([\s\S]*?)<\/span>/)?.[1] ?? '').matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">/g)].map((m) => m[1]);
      if (!days.length || !days.every(isRealDay)) {
        out.problems.push(`${name} does not open with its date`);
        continue;
      }
      firstDay.set(id, days.find((d) => d >= WATCH_DAY) ?? days.at(-1));
      const links = outside(html);
      if (!links.length) out.problems.push(`${name} has no source link`);
      const reads = readDays(html);
      if (reads.length !== links.length || !reads.length) out.problems.push(`${name} does not give the day each source was read`);
      if (reads.some((d) => d > WATCH_DAY)) out.problems.push(`${name} says a source was read after today`);
      const counts = [...html.matchAll(/(today|in (\d+) days?|(\d+) days? ago) as of <time datetime="(\d{4}-\d{2}-\d{2})">/g)];
      if (counts.length !== days.length) out.problems.push(`${name} has ${days.length} dates and ${counts.length} counts of days`);
      counts.forEach(([, words, ahead, ago, built], i) => {
        builtOn.add(built);
        const said = words === 'today' ? 0 : ahead !== undefined ? Number(ahead) : -Number(ago);
        if (days[i] && said !== daysBetween(built, days[i])) out.problems.push(`${name} says "${words}" as of ${built}, but ${days[i]} is ${daysBetween(built, days[i])} days from that day`);
      });
      const last = days.at(-1);
      if (kind === 'coming' && last < WATCH_DAY) out.problems.push(`${name} is listed as coming, but ${last} has passed`);
      if (kind === 'passed' && (last >= WATCH_DAY || daysBetween(last, WATCH_DAY) > WATCH_PASSED_DAYS)) out.problems.push(`${name} is listed as passed in the last ${WATCH_PASSED_DAYS} days, but its date is ${last}`);
      // A hand-kept item shows exactly the dates, links and read dates of its entry in the file.
      const entry = handDates.items.find((item) => item.id === id);
      if (/Kept by hand/.test(textOf(html))) {
        if (!entry) out.problems.push(`${name} says it is kept by hand, but data/watch-dates.json has no such item`);
        else {
          const want = [...new Set(entry.sources.map((s) => s.date ?? entry.date))].sort();
          if (want.join() !== days.join()) out.problems.push(`${name} shows ${days.join(' and ')}; the file says ${want.join(' and ')}`);
          if (entry.sources.map((s) => s.url).join(' ') !== links.join(' ')) out.problems.push(`${name} does not link exactly the sources the file gives`);
          if (entry.sources.map((s) => s.read).join() !== reads.join()) out.problems.push(`${name} does not show the read dates the file gives`);
          if (want.length > 1 && !textOf(html).includes('The sources give different dates')) out.problems.push(`${name} has sources with different dates and does not say so`);
        }
      } else if (!links.every((l) => l.startsWith('https://datatracker.ietf.org/doc/draft-'))) out.problems.push(`${name} is not kept by hand, and its source is not a draft on the IETF Datatracker`);
    }
  }
  for (const built of builtOn) if (built !== WATCH_DAY) out.problems.push(`/watch/: days are counted from ${built}, but the page was built on ${WATCH_DAY}`);
  // Every hand-kept date is on the page while it is due there, and nowhere once it is older.
  const shown = new Set([...coming, ...passed].map(([id]) => id));
  for (const item of handDates.items) {
    const last = [...item.sources.map((s) => s.date ?? item.date)].sort().at(-1);
    const due = last >= WATCH_DAY || daysBetween(last, WATCH_DAY) <= WATCH_PASSED_DAYS;
    if (due !== shown.has(item.id)) out.problems.push(`/watch/: the date "${item.id}" (${last}) ${due ? 'is missing from the page' : 'is still on the page, more than 30 days after it passed'}`);
  }
  coming.forEach(([id], i) => {
    if (i && firstDay.get(id) < firstDay.get(coming[i - 1][0])) out.problems.push(`/watch/: the dated item "${id}" is listed after a later date`);
  });
  if (coming.length && marker.length !== 1) out.problems.push('/watch/: the list of dates does not mark the day the page was built');
  // The timeline: every label points to a dated item in the list under it, which has passed the checks above
  // (a source link and the day it was read), and every item of the next 90 days has its label.
  const timeline = main.match(/<svg class="timeline"[\s\S]*?<\/svg>/)?.[0] ?? '';
  const labels = tagsOf(timeline).filter((t) => t.name === 'text' && t.attrs['data-for']).map((t) => t.attrs['data-for'].replace(/^date-/, ''));
  if ((timeline.match(/<circle\b/g) ?? []).length !== labels.length) out.problems.push('/watch/: the timeline has a mark without a label that points to its dated item');
  for (const id of labels) {
    const item = coming.find(([c]) => c === id);
    if (!item) out.problems.push(`/watch/: the timeline shows "${id}", which is not in the list of dates under it`);
    else if (!outside(item[1]).length || !readDays(item[1]).length) out.problems.push(`/watch/: the timeline shows "${id}", which has no source`);
  }
  const within = coming.filter(([id]) => firstDay.has(id) && daysBetween(WATCH_DAY, firstDay.get(id)) <= WATCH_TIMELINE_DAYS).map(([id]) => id);
  if (within.slice().sort().join() !== labels.slice().sort().join()) out.problems.push(`/watch/: the timeline shows ${labels.length} dates, but ${within.length} dated items fall in the next ${WATCH_TIMELINE_DAYS} days`);
  if (timeline && !/<title\b[^>]*>[^<]+<\/title>/.test(timeline)) out.problems.push('/watch/: the timeline has no text that says what it shows');

  // Proposals on the page: the link from the hand-kept list, the sentence and the day the proposal was read.
  const proposalOf = new Map(handProposals.items.map((p) => [proposalUrl(p), p]));
  const proposalsShown = new Map();
  for (const html of watched) {
    const [link] = outside(html);
    const name = `/watch/: the proposal "${textOf(html).slice(0, 50)}..."`;
    const entry = proposalOf.get(link);
    if (!link || !classifyProposal(link)) out.problems.push(`${name} has no link to a pull request or issue`);
    else if (!entry) out.problems.push(`${name} is not in data/watch-proposals.json`);
    else {
      proposalsShown.set(entry.key, html);
      if (!textOf(html).includes(entry.what)) out.problems.push(`${name} does not carry the sentence the file gives`);
      if (html.match(/as read on <time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1] !== entry.read) out.problems.push(`${name} does not show the day the proposal was read (${entry.read})`);
    }
  }
  for (const p of handProposals.items) if (!proposalsShown.has(p.key)) out.problems.push(`/watch/: the proposal ${p.key} is missing from the page`);
  out.notes.push(`${coming.length} dates coming (${labels.length} on the timeline) and ${passed.length} passed, counted from ${WATCH_DAY}; ${handDates.items.length} hand-kept dates and ${handProposals.items.length} hand-kept proposals, each with a source link and a read date`);

  const file = join(ROOT, 'data', 'watch.json');
  if (!existsSync(file)) {
    if (!textOf(main).includes('No data yet')) out.problems.push('/watch/: there is no data/watch.json, and the page does not say "No data yet"');
    if (watchLive) out.problems.push('/watch/: a page with no data must be noindex');
    if (lines.length || unread.length) out.problems.push('/watch/: lines without a data file');
    if (/class="strip-number"/.test(main)) out.problems.push('/watch/: numbers for this week without a data file');
    if (/class="proposal-state"/.test(main)) out.problems.push('/watch/: a proposal shows a state without a data file');
    if ([...coming, ...passed].some(([, html]) => !/Kept by hand/.test(textOf(html)))) out.problems.push('/watch/: a date read by code without a data file');
    for (const name of WATCH_FILES) if (existsSync(join(DIST, 'watch', name))) out.problems.push(`/watch/${name} exists without a data file`);
    if (/class="watch-line"/.test(find('/').html)) out.problems.push('the home page has a line on /watch/, which has no data yet');
    if (papers.length || papersUnread.length || /id="research"/.test(main)) out.problems.push('/watch/: papers without a data file');
    if (ownTrackers.length || /id="my-own-work"/.test(main)) out.problems.push('/watch/: the state of his own trackers without a data file');
    if (sinceRead.length || /id="changed-since-read"/.test(main)) out.problems.push('/watch/: it lists documents changed since a tracker read them, without a data file');
    for (const p of pages.filter((x) => /^\/trackers\/[^/]+\/$/.test(x.path))) if (/class="label since-read"/.test(p.html)) out.problems.push(`${p.path}: it says which sources changed since they were read, but /watch/ has no data`);
    return out.notes.push('no data/watch.json yet: the page says "No data yet", is noindex, nothing links to it, and it has no feed or data files');
  }

  const data = JSON.parse(await readFile(file, 'utf8'));
  const isStamp = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v) && !Number.isNaN(Date.parse(v));
  const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  if (!isStamp(data.generated)) return out.problems.push(`data/watch.json: "generated" isn't a UTC timestamp: ${JSON.stringify(data.generated)}`);
  // With --today the day is given; otherwise the clock decides, with five minutes' grace.
  const fromFuture = [...args].some((a) => a.startsWith('--today=')) ? data.generated.slice(0, 10) > addDays(TODAY, 1) : Date.parse(data.generated) > Date.now() + 5 * 60_000;
  if (fromFuture) out.problems.push(`data/watch.json: generated ${data.generated} is in the future`);
  if (!times(main).includes(data.generated)) out.problems.push(`/watch/: the page does not show when the data was generated (${data.generated})`);
  if (!Array.isArray(data.sources)) return out.problems.push('data/watch.json: no list of sources');

  const SIGNALS = ['commit', 'changed', 'title', 'version', 'revision', 'state'];
  const byLink = new Map();
  for (const s of data.sources) {
    const name = `data/watch.json: ${s.key}`;
    if (typeof s.ok !== 'boolean') out.problems.push(`${name}: "ok" must be true or false`);
    if (s.last_read !== null && !isStamp(s.last_read)) out.problems.push(`${name}: "last_read" isn't a UTC timestamp`);
    else if (s.last_read > data.generated) out.problems.push(`${name}: last read ${s.last_read}, later than the file was generated (${data.generated})`);
    if (s.ok && s.last_read !== data.generated) out.problems.push(`${name}: marked as read in this run, but last read ${s.last_read}`);
    if (!s.ok && s.last_read === data.generated) out.problems.push(`${name}: marked as not read, but its last read is this run`);
    if (!s.last_read && SIGNALS.some((f) => f in s)) out.problems.push(`${name}: holds values, but was never read`);
    if (s.last_read && !isDay(s.changed)) out.problems.push(`${name}: was read, but has no date of its last change`);
    if (isDay(s.changed) && s.last_read && s.changed > s.last_read.slice(0, 10)) out.problems.push(`${name}: changed ${s.changed}, after it was last read (${s.last_read})`);
    if (s.kind === 'github' || s.kind === 'ietf') byLink.set(linksOf(s).document, s);
    else out.problems.push(`${name}: unknown kind`);
    if ('expires' in s && (s.kind !== 'ietf' || !isRealDay(s.expires) || !isDay(s.changed) || s.expires <= s.changed)) out.problems.push(`${name}: its expiry date isn't a day after its last change: ${JSON.stringify(s.expires)}`);
  }

  // What the data file holds on the proposals, by the same rules as the sources.
  const proposalData = new Map();
  for (const p of Array.isArray(data.proposals) ? data.proposals : []) {
    const name = `data/watch.json: ${p.key}`;
    proposalData.set(p.key, p);
    if (typeof p.ok !== 'boolean') out.problems.push(`${name}: "ok" must be true or false`);
    if (p.last_read !== null && !isStamp(p.last_read)) out.problems.push(`${name}: "last_read" isn't a UTC timestamp`);
    else if (p.last_read > data.generated) out.problems.push(`${name}: last read ${p.last_read}, later than the file was generated (${data.generated})`);
    if (p.ok && p.last_read !== data.generated) out.problems.push(`${name}: marked as read in this run, but last read ${p.last_read}`);
    if (!p.ok && p.last_read === data.generated) out.problems.push(`${name}: marked as not read, but its last read is this run`);
    if (!p.last_read && ['state', 'title', 'updated'].some((f) => f in p)) out.problems.push(`${name}: holds values, but was never read`);
    if (p.last_read && !['open', 'merged', 'closed'].includes(p.state)) out.problems.push(`${name}: was read, but its state is not open, merged or closed`);
    if (p.last_read && !isRealDay(p.updated)) out.problems.push(`${name}: was read, but has no date of its last activity`);
    else if (p.last_read && isStamp(p.last_read) && p.updated > p.last_read.slice(0, 10)) out.problems.push(`${name}: last activity ${p.updated}, after it was last read (${p.last_read})`);
  }
  const STATE_SHOWN = { open: 'Open', merged: 'Merged', closed: 'Closed without a merge' };
  for (const [key, html] of proposalsShown) {
    const p = proposalData.get(key);
    const name = `/watch/: the proposal ${key}`;
    const state = textOf(html.match(/<span class="proposal-state">([\s\S]*?)<\/span>/)?.[1] ?? '');
    if (!p?.last_read) {
      if (state) out.problems.push(`${name} shows a state that data/watch.json doesn't hold`);
      else if (!textOf(html).includes('has not been read yet')) out.problems.push(`${name} has no state and does not say it has not been read yet`);
      continue;
    }
    if (state !== STATE_SHOWN[p.state]) out.problems.push(`${name} shows "${state}"; the data says ${p.state}`);
    if (html.match(/Last activity <time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1] !== p.updated) out.problems.push(`${name} does not show the day of its last activity (${p.updated})`);
    if (!times(html).includes(p.last_read.slice(0, 10))) out.problems.push(`${name} does not show the day its state was last read (${p.last_read.slice(0, 10)})`);
    if (textOf(html).includes('Could not be read today') === p.ok) out.problems.push(`${name} ${p.ok ? 'says it could not be read, but it was' : 'does not say "Could not be read today"'}`);
  }
  // A draft's expiry date on the page is the one the data holds, with the day it was read.
  for (const [id, html] of [...coming, ...passed].filter(([, h]) => !/Kept by hand/.test(textOf(h)))) {
    const s = byLink.get(outside(html)[0]);
    const shownDay = html.match(/<span class="date-day"><time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1];
    if (!s?.last_read || s.expires !== shownDay) out.problems.push(`/watch/: the dated item "${id}" shows an expiry date that data/watch.json doesn't hold`);
    else if (readDays(html)[0] !== s.last_read.slice(0, 10)) out.problems.push(`/watch/: the dated item "${id}" does not show the day its date was last read`);
    else if (textOf(html).includes('Could not be read today') === s.ok) out.problems.push(`/watch/: the dated item "${id}" ${s.ok ? 'says it could not be read, but it was' : 'does not say "Could not be read today"'}`);
  }
  // This week's numbers are shown only for data that is fresh on the day of the build.
  const dataAge = daysBetween(data.generated.slice(0, 10), WATCH_DAY);
  const hasNumbers = /class="strip-number"/.test(main);
  if (hasNumbers !== (dataAge >= 0 && dataAge <= WATCH_STALE_DAYS)) out.problems.push(`/watch/: "This week" ${hasNumbers ? 'shows numbers' : 'shows no numbers'}, but the data is ${dataAge} days old on ${WATCH_DAY}`);
  if (hasNumbers) {
    const numbers = [...main.matchAll(/<span class="strip-number">(\d+)<\/span>/g)].map((m) => Number(m[1]));
    const weekFrom = addDays(data.generated.slice(0, 10), -6);
    const changedThisWeek = lines.filter((line) => (line.match(/Last changed <time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1] ?? '') >= weekFrom);
    const soonTo = addDays(WATCH_DAY, 30);
    const soon = coming.filter(([, html]) => [...(html.match(/<span class="date-day">([\s\S]*?)<\/span>/)?.[1] ?? '').matchAll(/datetime="([^"]+)"/g)].some((m) => m[1] >= WATCH_DAY && m[1] <= soonTo));
    const want = [changedThisWeek.length, changedThisWeek.filter((line) => outside(line)[0]?.startsWith('https://datatracker.ietf.org/')).length, soon.length];
    if (numbers.join() !== want.join()) out.problems.push(`/watch/: "This week" shows ${numbers.join(', ')}; the page's own lines and dates give ${want.join(', ')}`);
    const strip = main.match(/<div class="strip">[\s\S]*?<\/div>/)?.[0] ?? '';
    for (const d of [weekFrom, data.generated.slice(0, 10), WATCH_DAY, soonTo]) if (!times(strip).includes(d)) out.problems.push(`/watch/: "This week" does not show the date ${d} of its windows`);
  }

  for (const line of lines) {
    const [link] = outside(line);
    const name = `/watch/: the line "${textOf(line).slice(0, 50)}..."`;
    if (!link) {
      out.problems.push(`${name} has no source link`);
      continue;
    }
    const changed = line.match(/Last changed <time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1];
    if (!changed) out.problems.push(`${name} has no date of its last change`);
    if (outside(line).length < 2) out.problems.push(`${name} has no link to the change itself`);
    const s = byLink.get(link);
    if (!s?.last_read) {
      out.problems.push(`${name} shows a state that data/watch.json doesn't hold`);
      continue;
    }
    if (changed !== s.changed) out.problems.push(`${name} says last changed ${changed}; the data says ${s.changed}`);
    const saysUnread = textOf(line).includes('Could not be read today');
    if (saysUnread === s.ok) out.problems.push(`${name} ${s.ok ? 'says it could not be read, but it was' : 'does not say "Could not be read today"'}`);
    if (!times(line).includes(s.last_read.slice(0, 10))) out.problems.push(`${name} does not show the day it was last read (${s.last_read.slice(0, 10)})`);
    if (times(line).some((t) => t > data.generated.slice(0, 10))) out.problems.push(`${name} shows a date after the data was generated`);
  }
  for (const item of unread) {
    const [link] = outside(item);
    if (!link) out.problems.push(`/watch/: "${textOf(item).slice(0, 50)}..." (not read yet) has no source link`);
    else if (byLink.get(link)?.last_read) out.problems.push(`/watch/: "${textOf(item).slice(0, 50)}..." is listed as not read yet, but the data holds a state for it`);
  }
  // The page's three files say what the page says: the feed, the data as JSON and the documents as CSV.
  const fileText = new Map();
  for (const name of WATCH_FILES) {
    const path = join(DIST, 'watch', name);
    if (!existsSync(path)) out.problems.push(`/watch/${name} is missing`);
    else fileText.set(name, await readFile(path, 'utf8'));
    if (!tagsOf(main).some((t) => t.name === 'a' && (t.attrs.href ?? '').endsWith(`/watch/${name}`))) out.problems.push(`/watch/: the page has no link to ${name}`);
  }
  for (const phrase of ['How to cite this page:', 'are not covered']) if (!textOf(main).includes(phrase)) out.problems.push(`/watch/: the page no longer says "${phrase}"`);
  const changeLinks = lines.map((line) => outside(line)[1]);
  const lineDays = lines.map((line) => line.match(/Last changed <time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1]);
  const statesShown = [...proposalsShown.values()].filter((html) => /class="proposal-state"/.test(html)).length;
  if (fileText.has('feed.xml')) {
    const feed = fileText.get('feed.xml');
    for (const problem of xmlProblems(feed)) out.problems.push(`watch/feed.xml: ${problem}`);
    if (!/<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom"/.test(feed)) out.problems.push('watch/feed.xml: not an Atom feed');
    const head = feed.split('<entry>')[0];
    for (const el of ['<id>', '<title>', '<author>', 'rel="self"', `<updated>${data.generated}</updated>`]) if (!head.includes(el)) out.problems.push(`watch/feed.xml: the feed has no ${el}`);
    const entries = [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
    if (entries.length !== lines.length + statesShown + papers.length) out.problems.push(`watch/feed.xml: ${entries.length} entries; the page has ${lines.length} lines, ${statesShown} proposals with a state and ${papers.length} papers`);
    const ids = new Set();
    const linked = new Map();
    for (const entry of entries) {
      const id = entry.match(/<id>([^<]+)<\/id>/)?.[1];
      const link = decode(entry.match(/<link rel="alternate"[^>]*href="([^"]+)"/)?.[1] ?? '');
      if (!id || ids.has(id)) out.problems.push(`watch/feed.xml: an entry has no id of its own (${id})`);
      ids.add(id);
      for (const el of ['<title>', '<updated>', '<published>', '<content type="html">']) if (!entry.includes(el)) out.problems.push(`watch/feed.xml: the entry ${link} has no ${el}`);
      linked.set(link, entry.match(/<updated>(\d{4}-\d{2}-\d{2})T/)?.[1]);
      if (/<script\b/i.test(decode(entry))) out.problems.push(`watch/feed.xml: the entry ${link} carries a script`);
    }
    changeLinks.forEach((link, i) => {
      if (!linked.has(link)) out.problems.push(`watch/feed.xml: no entry for the change ${link}`);
      else if (linked.get(link) !== lineDays[i]) out.problems.push(`watch/feed.xml: the entry for ${link} is dated ${linked.get(link)}; the page says ${lineDays[i]}`);
    });
    for (const [key, html] of proposalsShown) if (/class="proposal-state"/.test(html) && !linked.has(outside(html)[0])) out.problems.push(`watch/feed.xml: no entry for the proposal ${key}`);
    for (const m of decode(feed).matchAll(/href="([^"]+)"/g)) if (!/^https:\/\//.test(decode(m[1]))) out.problems.push(`watch/feed.xml: a link that isn't absolute: ${m[1]}`);
  }
  if (fileText.has('watch.json')) {
    let json = null;
    try {
      json = JSON.parse(fileText.get('watch.json'));
    } catch (error) {
      out.problems.push(`watch/watch.json: ${error.message}`);
    }
    if (json) {
      if (json.generated !== data.generated) out.problems.push(`watch/watch.json: generated ${json.generated}; the data says ${data.generated}`);
      if (!textOf(main).includes(json.how_to_cite ?? '\u0000')) out.problems.push('watch/watch.json: its citation is not the one on the page');
      if (json.license?.url !== WATCH_LICENSE_URL || !json.license?.not_covered) out.problems.push('watch/watch.json: it does not name the license and what the license leaves out');
      const got = (json.documents ?? []).map((d) => `${d.change_url} ${d.last_changed}`);
      const want = changeLinks.map((link, i) => `${link} ${lineDays[i]}`);
      if (got.join('\n') !== want.join('\n')) out.problems.push('watch/watch.json: its documents are not the page\'s lines, in the page\'s order');
      if ((json.documents_not_read_yet ?? []).length !== unread.length) out.problems.push('watch/watch.json: its documents not read yet are not the page\'s');
      if ((json.dates?.coming ?? []).map((d) => d.id).join() !== coming.map(([id]) => id).join()) out.problems.push('watch/watch.json: its coming dates are not the page\'s');
      if ((json.dates?.passed ?? []).map((d) => d.id).join() !== passed.map(([id]) => id).join()) out.problems.push('watch/watch.json: its passed dates are not the page\'s');
      if ((json.proposals ?? []).map((p) => p.url).join() !== watched.map((html) => outside(html)[0]).join()) out.problems.push('watch/watch.json: its proposals are not the page\'s');
      const numbers = [...main.matchAll(/<span class="strip-number">(\d+)<\/span>/g)].map((m) => Number(m[1]));
      const week = json.this_week ? [json.this_week.documents_changed, json.this_week.new_draft_revisions, json.this_week.dates_coming?.count] : [];
      if (week.join() !== numbers.join()) out.problems.push(`watch/watch.json: this week's numbers are ${week.join(', ') || 'none'}; the page shows ${numbers.join(', ') || 'none'}`);
    }
  }
  if (fileText.has('watch.csv')) {
    const [head, ...rows] = parseCsv(fileText.get('watch.csv'));
    const at = (name) => head.indexOf(name);
    if (['Document', 'Last changed', 'Change link', 'Commit title (quoted)', 'Version line (quoted)'].some((name) => at(name) < 0)) out.problems.push('watch/watch.csv: a column is missing');
    else {
      if (rows.map((r) => `${r[at('Change link')]} ${r[at('Last changed')]}`).join('\n') !== changeLinks.map((link, i) => `${link} ${lineDays[i]}`).join('\n')) out.problems.push('watch/watch.csv: its rows are not the page\'s lines, in the page\'s order');
      // Somebody else's words never start a cell bare: a spreadsheet would read "=..." as a formula.
      for (const r of rows) for (const name of ['Commit title (quoted)', 'Version line (quoted)']) if (r[at(name)] && !/^\u201C[\s\S]*\u201D$/.test(r[at(name)])) out.problems.push(`watch/watch.csv: a quoted cell is not inside quotation marks: ${r[at(name)].slice(0, 40)}`);
      for (const r of rows) for (const cell of r) if (/^[=+\-@\t\r]/.test(cell)) out.problems.push(`watch/watch.csv: a cell starts with a character a spreadsheet takes for a formula: ${cell.slice(0, 40)}`);
    }
  }
  // Changed since a tracker read it: worked out again here from the trackers' own notes and the data
  // file, and compared with the page, each tracker's line and the data file.
  const lastChange = new Map(data.sources.filter((x) => isRealDay(x.changed)).map((x) => [x.key, x.changed]));
  const due = []; // [tracker slug, document link]
  const readHere = new Map(); // tracker slug -> how many of its sources are read by this page
  for (const source of collectWatchSources(join(ROOT, 'content', 'trackers')).sources) {
    const changed = lastChange.get(source.key);
    if (!changed) continue;
    for (const by of source.cited_by) {
      readHere.set(by.tracker, (readHere.get(by.tracker) ?? 0) + 1);
      if (!isRealDay(by.read)) out.problems.push(`/watch/: no read day for ${source.key} in the tracker ${by.tracker}`);
      else if (changed > by.read) due.push([by.tracker, linksOf(source).document]);
    }
  }
  // The papers: each one the trackers cite is on the page once, with the version and the days the
  // data file holds, a link to the paper and a link to that version, and nothing else from outside.
  const citedPapers = collectWatchSources(join(ROOT, 'content', 'trackers')).papers;
  const paperData = new Map((Array.isArray(data.papers) ? data.papers : []).map((x) => [x.key, x]));
  const paperRead = (x) => x && Number.isInteger(x.version) && x.version >= 1 && isRealDay(x.changed) && isRealDay(x.first) && x.first <= x.changed && typeof x.last_read === 'string';
  const papersShown = new Map(papers.map((html) => [outside(html)[0], html]));
  if (papersShown.size !== papers.length) out.problems.push('/watch/: a paper is listed twice, or has no link');
  for (const x of paperData.values()) {
    if (x.last_read && x.last_read > data.generated) out.problems.push(`data/watch.json: ${x.key} was read after the file was generated`);
    if (isRealDay(x.changed) && x.changed > data.generated.slice(0, 10)) out.problems.push(`data/watch.json: ${x.key} has a version dated after the file was generated`);
    if (!citedPapers.some((c) => c.key === x.key)) out.notes.push(`data/watch.json holds ${x.key}, which no tracker cites now; the page leaves it out`);
  }
  for (const paper of citedPapers) {
    const x = paperData.get(paper.key);
    const html = papersShown.get(paperLinks(paper).document);
    if (!paperRead(x)) {
      if (html) out.problems.push(`/watch/: ${paper.key} shows a version, and the data file has none for it`);
      if (!papersUnread.some((u) => outside(u)[0] === paperLinks(paper).document)) out.problems.push(`/watch/: ${paper.key} is cited by a tracker and is not on the page`);
      continue;
    }
    if (!html) {
      out.problems.push(`/watch/: ${paper.key} has been read and is not listed`);
      continue;
    }
    const links = outside(html);
    const want = paperLinks({ ...paper, version: x.version });
    if (links.length !== 2 || links[1] !== want.change) out.problems.push(`/watch/: ${paper.key} needs a link to the paper and to version ${x.version}, and nothing else from outside`);
    if (!new RegExp(`version ${x.version}\\b[^,]{0,40},\\s*dated`).test(textOf(html))) out.problems.push(`/watch/: ${paper.key} doesn't show version ${x.version}`);
    const days = times(html);
    if (days[0] !== x.changed || (x.version > 1 && days[1] !== x.first)) out.problems.push(`/watch/: ${paper.key} shows other dates than the data file's`);
    if (x.version === 1 && x.first !== x.changed) out.problems.push(`data/watch.json: ${paper.key} is at version 1 with two different dates`);
    for (const by of paper.cited_by) {
      readHere.set(by.tracker, (readHere.get(by.tracker) ?? 0) + 1);
      if (!isRealDay(by.read)) out.problems.push(`/watch/: no read day for ${paper.key} in the tracker ${by.tracker}`);
      else if (x.changed > by.read) due.push([by.tracker, want.document]);
    }
  }
  if (papers.length + papersUnread.length !== citedPapers.length) out.problems.push(`/watch/: ${papers.length + papersUnread.length} papers on the page; the trackers cite ${citedPapers.length}`);
  if ((papers.length || papersUnread.length) && !/<h2 id="research">/.test(main)) out.problems.push('/watch/: the section "Research the trackers cite" is missing');
  if (fileText.has('watch.json')) {
    try {
      const listed = (JSON.parse(fileText.get('watch.json')).papers ?? []).map((x) => `${x.version_url} ${x.version_dated}`).join('\n');
      if (listed !== papers.map((html) => `${outside(html)[1]} ${times(html)[0]}`).join('\n')) out.problems.push("watch/watch.json: its papers are not the page's, in the page's order");
    } catch {
      // reported above
    }
  }
  // My own trackers and tests: every tracker once, with the day its own page gives and the count of
  // sources worked out above; the catalog's count and newest entry as /attacks/ shows them.
  if (!/<h2 id="my-own-work">/.test(main)) out.problems.push('/watch/: the section "My own trackers and tests" is missing');
  if (ownTrackers.length !== trackerPages.length) out.problems.push(`/watch/: ${ownTrackers.length} of his trackers listed; the site has ${trackerPages.length}`);
  for (const page of trackerPages) {
    const slug = page.path.split('/')[2];
    const html = ownTrackers.find((x) => tagsOf(x).some((t) => t.name === 'a' && (t.attrs.href ?? '').endsWith(`/trackers/${slug}/`)));
    if (!html) {
      out.problems.push(`/watch/: ${page.path} is not in "My own trackers and tests"`);
      continue;
    }
    if (times(html)[0] !== lastCheckedOf(page.html)) out.problems.push(`/watch/: ${page.path} is shown as last checked ${times(html)[0]}; its own page says ${lastCheckedOf(page.html)}`);
    const said = textOf(html);
    const read = readHere.get(slug) ?? 0;
    const want = due.filter(([s2]) => s2 === slug).length;
    const saidRead = /none of its sources is read here/.test(said) ? 0 : Number(said.match(/(\d+) of its sources read here/)?.[1]);
    const saidChanged = /none changed since/.test(said) || !saidRead ? 0 : Number(said.match(/(\d+) changed since/)?.[1]);
    if (saidRead !== read || saidChanged !== want) out.problems.push(`/watch/: ${page.path} is shown with ${saidChanged} of ${saidRead} sources changed; the notes and the data give ${want} of ${read}`);
    if (outside(html).length) out.problems.push(`/watch/: the line for ${page.path} links outside the site`);
  }
  const catalogPage = find('/attacks/');
  if (catalogPage) {
    const ids = [...catalogPage.html.matchAll(/<section class="attack" id="([^"]+)"/g)].map((m) => m[1]);
    const ownText = textOf(main.match(/<h2 id="my-own-work">[\s\S]*?(?=<h2 )/)?.[0] ?? '');
    const saidCount = Number(ownText.match(/has (\d+) published attacks?/)?.[1]);
    if (ids.length && saidCount !== ids.length) out.problems.push(`/watch/: it says the attack catalog has ${saidCount} attacks; /attacks/ lists ${ids.length}`);
    const newest = main.match(/href="[^"]*\/attacks\/#([^"]+)"/)?.[1];
    if (ids.length && !ids.includes(newest)) out.problems.push(`/watch/: its newest attack, ${newest}, is not an entry on /attacks/`);
  }
  if (!/<h2 id="changed-since-read">/.test(main)) out.problems.push('/watch/: the section "Changed since a tracker read it" is missing');
  if (sinceRead.length !== due.length) out.problems.push(`/watch/: ${sinceRead.length} documents listed as changed since a tracker read them; the notes and the data give ${due.length}`);
  for (const html of sinceRead) {
    const [changedDay, readOn] = times(html);
    const tracker = tagsOf(html).find((t) => t.name === 'a' && /\/trackers\/[^/]+\/$/.test(t.attrs.href ?? ''))?.attrs.href.match(/\/trackers\/([^/]+)\/$/)?.[1];
    const doc = outside(html)[0];
    if (!isRealDay(changedDay) || !isRealDay(readOn) || !(changedDay > readOn)) out.problems.push(`/watch/: ${doc} is listed as changed since it was read, but its dates are ${changedDay} and ${readOn}`);
    if (!due.some(([slug, link]) => slug === tracker && link === doc)) out.problems.push(`/watch/: ${doc} is listed as changed since ${tracker} read it, and the notes and the data don't say so`);
    if (outside(html).length !== 2) out.problems.push(`/watch/: the entry for ${doc} needs the document and the change, and nothing else from outside`);
  }
  if (!sinceRead.length && !/None\./.test(textOf(main.match(/<h2 id="changed-since-read">[\s\S]*?<\/p>/)?.[0] ?? ''))) out.problems.push('/watch/: nothing changed since it was read, and the page doesn\'t say "None."');
  for (const p of pages.filter((x) => /^\/trackers\/[^/]+\/$/.test(x.path))) {
    const slug = p.path.split('/')[2];
    const said = p.html.match(/<p class="label since-read">([\s\S]*?)<\/p>/)?.[1];
    const read = readHere.get(slug) ?? 0;
    const want = due.filter(([s2]) => s2 === slug).length;
    if (!read) {
      if (said) out.problems.push(`${p.path}: it has a line on sources read every day, and none of its sources is`);
      continue;
    }
    if (!said) {
      out.problems.push(`${p.path}: ${read} of its sources are read every day, and the page doesn't say which changed`);
      continue;
    }
    const text = textOf(said);
    const total = Number(text.match(/^(\d+) of this page's sources/)?.[1]);
    const changedSaid = /None has changed/.test(text) ? 0 : Number(text.match(/(\d+) ha(?:s|ve) changed/)?.[1]);
    if (total !== read || changedSaid !== want) out.problems.push(`${p.path}: it says ${changedSaid} of ${total} sources changed since they were read; the notes and the data give ${want} of ${read}`);
  }
  if (fileText.has('watch.json')) {
    try {
      const n = JSON.parse(fileText.get('watch.json')).changed_since_a_tracker_read_it?.items?.length;
      if (n !== due.length) out.problems.push(`watch/watch.json: ${n} documents changed since a tracker read them; the notes and the data give ${due.length}`);
    } catch {
      // reported above
    }
  }
  out.notes.push(`${due.length} of ${[...readHere.values()].reduce((a2, b2) => a2 + b2, 0)} citations: the document changed after the tracker read it; the page, each tracker's line and the data file agree`);
  if (citedPapers.length) out.notes.push(`${papers.length} of ${citedPapers.length} papers the trackers cite show a version read from arXiv`);

  // The home page's line on this page carries the page's own first number, or none.
  const homeLine = find('/').html.match(/<p class="watch-line">([\s\S]*?)<\/p>/)?.[1];
  if (!homeLine) out.problems.push('the home page has no line on /watch/');
  else {
    const shown = homeLine.match(/>(\d+) of the (\d+) specification documents/);
    const first = main.match(/<span class="strip-number">(\d+)<\/span>/)?.[1];
    if (Boolean(shown) !== Boolean(first)) out.problems.push(`the home page ${shown ? 'gives a number for this week, but /watch/ shows none' : 'gives no number for this week, but /watch/ shows one'}`);
    else if (shown && (shown[1] !== first || Number(shown[2]) !== lines.length)) out.problems.push(`the home page says ${shown[1]} of ${shown[2]} documents changed; /watch/ says ${first} of ${lines.length}`);
  }

  const failed = data.sources.filter((s) => !s.ok).length;
  out.notes.push(`the feed, the data file and the CSV carry the page's ${lines.length} lines; the home page's number is the page's`);
  out.notes.push(`${lines.length} lines and ${unread.length} documents not read yet on the page; data generated ${data.generated}, ${data.sources.length} sources, ${failed} not read in that run`);
  if (failed) out.warnings.push(`data/watch.json: ${failed} of ${data.sources.length} sources could not be read in the run of ${data.generated}`);
  // The page says when its data was read, so old data is honest. It is still worth a nudge.
  const age = daysBetween(data.generated.slice(0, 10), TODAY);
  if (age > WATCH_STALE_DAYS) out.warnings.push(`data/watch.json: generated ${dateText(data.generated.slice(0, 10))}, ${age} days ago; the page shows that date, and a fresh read is due`);
});

// 23. The one page with a form, and the function that answers it.
await check('23. Seller check: one form that sends one address to its own page; no script; a policy that lets a form send here and nowhere else; the function keeps that policy', async (out) => {
  const page = find(TOOL_PATH);
  if (!page) {
    out.problems.push(`${TOOL_PATH} is missing`);
    return;
  }
  const forms = page.tags.filter((t) => t.name === 'form');
  const inputs = page.tags.filter((t) => ['input', 'select', 'textarea'].includes(t.name));
  const buttons = page.tags.filter((t) => t.name === 'button');
  if (forms.length !== 1) out.problems.push(`${TOOL_PATH}: ${forms.length} forms, expected 1`);
  else {
    const form = forms[0];
    if ((form.attrs.method ?? 'get').toLowerCase() !== 'get') out.problems.push(`${TOOL_PATH}: the form must use GET`);
    const target = new URL(form.attrs.action ?? '', site.url + TOOL_PATH);
    if (target.origin !== new URL(site.url).origin || target.pathname !== new URL(site.url + TOOL_PATH).pathname) out.problems.push(`${TOOL_PATH}: the form sends to ${form.attrs.action}, not to its own page`);
  }
  if (inputs.length !== 1 || inputs[0].name !== 'input' || inputs[0].attrs.name !== 'u' || inputs[0].attrs.type !== 'url') out.problems.push(`${TOOL_PATH}: expected one field, <input type="url" name="u">`);
  if (buttons.length !== 1 || buttons[0].attrs.type !== 'submit') out.problems.push(`${TOOL_PATH}: expected one submit button`);
  if (page.html.split(RESULT_MARKER).length !== 2) out.problems.push(`${TOOL_PATH}: the place for the result must appear once`);
  if (page.html.split(VALUE_MARKER).length !== 2) out.problems.push(`${TOOL_PATH}: the place for the pasted address must appear once`);

  // Only this page may let a form send, and only to this site.
  const policy = (p) => p.tags.find((t) => t.name === 'meta' && t.attrs['http-equiv'] === 'Content-Security-Policy')?.attrs.content ?? '';
  for (const p of pages) {
    const formAction = policy(p).match(/form-action ([^;]+)/)?.[1];
    const want = p.path === TOOL_PATH ? "'self'" : "'none'";
    if (formAction !== want) out.problems.push(`${p.path}: form-action is ${formAction}, expected ${want}`);
  }

  // The function sends its own headers (the host's _headers file doesn't reach a function's answer).
  const fnFile = join(ROOT, 'functions', 'tools', 'check-a-seller', 'index.js');
  if (!existsSync(fnFile)) out.problems.push('functions/tools/check-a-seller/index.js is missing');
  else {
    const fn = await readFile(fnFile, 'utf8');
    const fnPolicy = fn.match(/const CSP = "([^"]+)"/)?.[1] ?? '';
    const expected = `${policy(page)}; frame-ancestors 'none'`;
    if (fnPolicy !== expected) out.problems.push(`the function's Content-Security-Policy differs from the page's:\n      function: ${fnPolicy}\n      page:     ${expected}`);
    if (/\bPAYMENT-SIGNATURE\b|\bX-PAYMENT\b(?!-)/.test(fn)) out.problems.push('the function must never send a payment header');
    if (!/redirect: 'manual'/.test(fn)) out.problems.push('the function must not follow redirects');
  }
  // The static host has no function: its headers file must not promise a form elsewhere.
  const headers = await readFile(join(ROOT, 'deploy', 'cloudflare', '_headers'), 'utf8');
  if (!/form-action 'none'/.test(headers)) out.problems.push("deploy/cloudflare/_headers: the site-wide policy must keep form-action 'none'");
  out.notes.push(`${TOOL_PATH}: one GET form to its own page, one address field, no script; ${pages.length - 1} other pages allow no form`);
});

// ---------------------------------------------------------------- summary

const failed = results.filter((r) => r.problems.length);
const warned = results.reduce((n, r) => n + r.warnings.length, 0);
console.log(
  failed.length
    ? `\n${failed.length} of ${results.length} checks failed${warned ? `, ${warned} warnings` : ''}.`
    : `\nAll ${results.length} checks passed${warned ? `, ${warned} warnings` : ''}.`,
);
process.exit(failed.length ? 1 : 0);
