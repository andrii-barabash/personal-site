// Renders the share images social sites show for a page (1200 × 630) with a
// local Chrome in headless mode. Chrome is only needed here, never by the build.
//
// - static/share.png, the default, from scripts/share-image.html. Run this
//   again after changing the name or the positioning line.
// - share.png next to each tracker's and answer's index.md: what the page is
//   and its title. The build fails if one is missing or shows an old title, so
//   run this after adding a tracker or an answer, or changing one's title.
//
//   npm run share-image                      uses Google Chrome in /Applications
//   CHROME=/path/to/chrome npm run share-image

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { shareText, writePngText } from './png-text.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
  console.error(`Chrome not found at ${chrome}. Set CHROME to its path.`);
  process.exit(1);
}

function screenshot(html, out) {
  execFileSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--allow-file-access-from-files',
      '--virtual-time-budget=5000',
      '--window-size=1200,630',
      `--screenshot=${out}`,
      pathToFileURL(html).href,
    ],
    { stdio: 'ignore' },
  );
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const font = (file) => pathToFileURL(join(ROOT, 'static', 'fonts', file)).href;

/**
 * One page's image, in the default image's style: the kind of page in blue
 * mono, the title in ink, and the name in the home page's blue-over-red
 * overprint, small, beside the domain. The title shrinks until it fits.
 */
const pageHtml = (kind, title) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  @font-face { font-family: "IBM Plex Sans Condensed"; src: url("${font('IBMPlexSansCondensed-SemiBold-Latin1.woff2')}") format("woff2"); font-weight: 600; }
  @font-face { font-family: "IBM Plex Mono"; src: url("${font('IBMPlexMono-Regular-Latin1.woff2')}") format("woff2"); font-weight: 400; }
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #f2f2f2; color: #1d1b18; }
  body { box-sizing: border-box; padding: 64px 88px 60px; display: flex; flex-direction: column; }
  .kind { margin: 0; font: 400 28px/1 "IBM Plex Mono", monospace; color: #2b5bd7; text-transform: uppercase; letter-spacing: 0.08em; }
  .title-box { flex: 1; min-height: 0; display: flex; align-items: center; }
  h1 { margin: 0; font: 600 84px/1.04 "IBM Plex Sans Condensed", sans-serif; letter-spacing: -0.005em; max-width: 1000px; }
  footer { display: flex; align-items: flex-end; justify-content: space-between; }
  .name { margin: 0; font: 600 52px/0.8 "IBM Plex Sans Condensed", sans-serif; text-transform: uppercase; isolation: isolate; }
  .name span { display: block; width: fit-content; }
  .blue { color: #2b5bd7; transform: rotate(-2.5deg); transform-origin: 0 100%; }
  .red { color: #e63b2e; mix-blend-mode: multiply; margin-top: -0.36em; transform: translateX(0.06em) rotate(1.5deg); transform-origin: 0 0; }
  .domain { margin: 0; font: 400 26px/1 "IBM Plex Mono", monospace; color: #55524d; }
</style>
</head>
<body>
<p class="kind">${esc(kind)}</p>
<div class="title-box"><h1>${esc(title)}</h1></div>
<footer>
  <p class="name" aria-label="Andrii Barabash"><span class="blue">Andrii</span><span class="red">Barabash</span></p>
  <p class="domain">andriibarabash.com</p>
</footer>
<script>
  document.fonts.ready.then(() => {
    const box = document.querySelector('.title-box');
    const h1 = document.querySelector('h1');
    let size = 84;
    while (size > 40 && h1.scrollHeight > box.clientHeight - 24) {
      size -= 2;
      h1.style.fontSize = size + 'px';
    }
  });
</script>
</body>
</html>
`;

/** Front matter of every index.md one folder down from content/<section>/. */
async function frontMatter(section) {
  const root = join(ROOT, 'content', section);
  const dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  const out = [];
  for (const name of dirs) {
    const text = await readFile(join(root, name, 'index.md'), 'utf8');
    const match = text.match(/^---\n([\s\S]*?)\n---/);
    if (!match) throw new Error(`content/${section}/${name}/index.md: no front matter`);
    out.push({ dir: join(root, name), data: parseYaml(match[1]) });
  }
  return out;
}

screenshot(join(ROOT, 'scripts', 'share-image.html'), join(ROOT, 'static', 'share.png'));
console.log('Wrote static/share.png');

const tmp = await mkdtemp(join(tmpdir(), 'share-image-'));
try {
  for (const [section, kind] of [['trackers', 'Tracker'], ['answers', 'Answer']]) {
    for (const { dir, data } of await frontMatter(section)) {
      const html = join(tmp, 'page.html');
      const out = join(dir, 'share.png');
      await writeFile(html, pageHtml(kind, data.title));
      screenshot(html, out);
      // The build reads this back to check the image shows the current title.
      await writeFile(out, writePngText(await readFile(out), 'Title', shareText(kind, data.title)));
      console.log(`Wrote ${relative(ROOT, out)}`);
    }
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
