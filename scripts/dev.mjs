// Local preview: builds the site, serves dist/ and rebuilds when a source file changes.
//   npm run dev            http://localhost:4000
//   PORT=5000 npm run dev  another port
// Serves files the way a static host does: /about -> /about/, missing paths -> 404.html.

import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT ?? 4000);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.vcf': 'text/vcard; charset=utf-8',
  '.json': 'application/json',
};

function build() {
  const result = spawnSync(process.execPath, [join(ROOT, 'build.mjs'), '--allow-todo'], { stdio: 'inherit' });
  if (result.status !== 0) console.error('Build failed; still serving the last good build.');
}

async function fileFor(urlPath) {
  const path = normalize(join(DIST, decodeURIComponent(urlPath)));
  if (path !== DIST && !path.startsWith(DIST + sep)) return null;
  const info = await stat(path).catch(() => null);
  if (info?.isFile()) return { path };
  if (info?.isDirectory()) {
    if (!urlPath.endsWith('/')) return { redirect: `${urlPath}/` };
    const index = join(path, 'index.html');
    if (await stat(index).catch(() => null)) return { path: index };
  }
  return null;
}

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, 'http://localhost');
  const found = await fileFor(pathname);
  if (found?.redirect) {
    res.writeHead(301, { Location: found.redirect + search });
    return res.end();
  }
  const path = found?.path ?? join(DIST, '404.html');
  const body = await readFile(path).catch(() => Buffer.from('Not built yet.'));
  res.writeHead(found ? 200 : 404, {
    'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}).listen(PORT, () => console.log(`Serving dist/ at http://localhost:${PORT}`));

build();

let timer;
for (const dir of ['content', 'templates', 'static', 'build.mjs']) {
  watch(join(ROOT, dir), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(build, 150);
  });
}
