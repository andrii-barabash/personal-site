// A small static file server that behaves like a static host:
// /about -> 301 /about/, /about/ -> about/index.html, anything missing -> 404.html.
// Used by `npm run dev` and by the Lighthouse step of `npm run check`.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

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

async function fileFor(root, urlPath) {
  const path = normalize(join(root, decodeURIComponent(urlPath)));
  if (path !== root && !path.startsWith(root + sep)) return null;
  const info = await stat(path).catch(() => null);
  if (info?.isFile()) return { path };
  if (info?.isDirectory()) {
    if (!urlPath.endsWith('/')) return { redirect: `${urlPath}/` };
    const index = join(path, 'index.html');
    if (await stat(index).catch(() => null)) return { path: index };
  }
  return null;
}

/** Serve `root` on `port` (0 picks a free one). Resolves to the listening server. */
export function serve(root, port) {
  const server = createServer(async (req, res) => {
    const { pathname, search } = new URL(req.url, 'http://localhost');
    const found = await fileFor(root, pathname);
    if (found?.redirect) {
      res.writeHead(301, { Location: found.redirect + search });
      return res.end();
    }
    const path = found?.path ?? join(root, '404.html');
    const body = await readFile(path).catch(() => Buffer.from('Not built yet.'));
    res.writeHead(found ? 200 : 404, {
      'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(port, 'localhost', () => resolve(server)));
}
