// Builds the site: Markdown + front matter in content/ -> static files in dist/.
//
//   node build.mjs               build, and fail if any TODO(Andrii) is left
//   node build.mjs --allow-todo  build anyway (used by `npm run dev` only)
//
// Same input, same output: no timestamps, no randomness, sorted file walks.

import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { parse as parseYaml } from 'yaml';

import { layout } from './templates/layout.mjs';
import { about, contact, home, notFound, vcard } from './templates/pages.mjs';
import { relativeUrl } from './templates/util.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const CONTENT = join(ROOT, 'content');
const STATIC = join(ROOT, 'static');
const DIST = join(ROOT, 'dist');
const HEADSHOT = join(STATIC, 'andrii-barabash.jpg');
const allowTodo = process.argv.includes('--allow-todo');

/** Split a Markdown file into its YAML front matter and its body. */
async function readMarkdown(path) {
  const text = (await readFile(path, 'utf8')).replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: text };
  return { data: parseYaml(match[1]) ?? {}, body: match[2] };
}

/** Width and height of a baseline or progressive JPEG, read from its SOF marker. */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

async function walk(dir) {
  const out = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

async function writePage(path, html) {
  const file = join(DIST, path, path.endsWith('/') ? 'index.html' : '');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

/** Problems that stop the build: images without alt text, and unfinished content. */
async function audit() {
  const errors = [];
  const todos = [];
  for (const file of await walk(DIST)) {
    if (!/\.(html|xml|txt|vcf)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    const name = relative(DIST, file);
    for (const img of text.match(/<img\b[^>]*>/g) ?? []) {
      if (!/\balt="[^"]+"/.test(img)) errors.push(`${name}: image without alt text: ${img}`);
    }
    text.split('\n').forEach((line, n) => {
      if (line.includes('TODO(Andrii)')) todos.push(`${name}:${n + 1}: ${line.trim()}`);
    });
  }
  return { errors, todos };
}

async function build() {
  const { data: site, body: bio } = await readMarkdown(join(CONTENT, 'site.md'));
  const { data: career } = await readMarkdown(join(CONTENT, 'career.md'));

  await rm(DIST, { recursive: true, force: true });
  await cp(STATIC, DIST, { recursive: true });

  const headshot = existsSync(HEADSHOT) ? jpegSize(await readFile(HEADSHOT)) : null;
  const notes = [];
  if (!headshot) notes.push('No headshot yet: add static/andrii-barabash.jpg (the About page shows it once it exists).');

  // Pages that read only site.md and career.md. Writing, projects and feeds come next.
  const pages = [
    { path: '/', meta: site.pages.home, render: (p) => home(site, p), preloadFonts: ['IBMPlexSansCondensed-SemiBold-Latin1.woff2'], mainClass: 'home' },
    { path: '/about/', meta: site.pages.about, ogType: 'profile', render: (p) => about(site, p, { bioHtml: marked.parse(bio), career, headshot }) },
    { path: '/contact/', meta: site.pages.contact, render: (p) => contact(site, p) },
  ];

  for (const { path, meta, render, ...rest } of pages) {
    const page = { path, title: meta.title, description: meta.description, url: (to) => relativeUrl(path, to), ...rest };
    await writePage(path, layout(site, page, render(page)));
  }

  // The 404 page is served at any depth, so its links are root-relative.
  const missing = { path: '/404.html', noindex: true, title: site.pages.notfound.title, description: site.pages.notfound.description, url: (to) => to };
  await writeFile(join(DIST, '404.html'), layout(site, missing, notFound(site, missing)));

  await writeFile(join(DIST, 'andrii-barabash.vcf'), vcard(site));

  const { errors, todos } = await audit();
  const files = (await walk(DIST)).length;
  for (const note of notes) console.log(`note: ${note}`);
  if (errors.length) {
    console.error(`Build failed:\n  ${errors.join('\n  ')}`);
    process.exit(1);
  }
  if (todos.length) {
    console.error(`${todos.length} TODO(Andrii) left in dist/:\n  ${todos.join('\n  ')}`);
    if (!allowTodo) process.exit(1);
  }
  console.log(`Built ${files} files into dist/.`);
}

await build();
