// Tells the search engines that use IndexNow (Bing and others) which pages a
// deploy added, changed or removed, so they crawl those pages soon instead of
// whenever they next come by. Google doesn't use IndexNow; it reads the sitemap.
//
//   node scripts/indexnow.mjs <before> <after>             wait for the live site, then send
//   node scripts/indexnow.mjs <before> <after> --dry-run   print what it would send; send nothing
//
// <before> and <after> are two builds of the site (dist/ folders), from before
// and after a push to main. A page counts as changed when its HTML differs by
// even one byte. When <before> has no key file, or a different key (the first
// deploy with IndexNow, a new key, or no build to compare with), every page in
// the sitemap is sent.
//
// Cloudflare Pages deploys the same push on its own, so before sending a page
// the script waits until the live site serves it exactly as built (a removed
// page must answer 404). It gives up after 15 minutes and sends only the pages
// that went live. A page that never matches has usually been changed again by
// a later push, whose own run sends it.
//
// The key is the name and the content of the one <key>.txt file in static/,
// which the build copies to the site root; `npm run check` (check 6) makes
// sure it's there. Search engines fetch that file to confirm the ping comes
// from the site. The repo is public, so the key is too: anyone could ask the
// search engines to crawl this site's pages, and nothing more. To change the
// key, replace the file.
//
// Runs in .github/workflows/indexnow.yml: for real after every push to main,
// and with --dry-run on pull requests.

import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const ENDPOINT = 'https://api.indexnow.org/indexnow';
const WAIT_MS = 15 * 60_000;
const POLL_MS = 15_000;
const KEY_NAME = /^[A-Za-z0-9-]{8,128}\.txt$/;
const ANSWERS = {
  200: 'received',
  202: 'received; the key check is pending',
  400: 'bad request',
  403: 'the key is not valid',
  422: 'the URLs or the key do not match the host',
  429: 'too many requests',
};

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const [beforeDir, afterDir] = args.filter((a) => !a.startsWith('--'));
if (!beforeDir || !afterDir) {
  console.error('Usage: node scripts/indexnow.mjs <before> <after> [--dry-run]');
  process.exit(2);
}

/** The IndexNow key of a build: the root .txt file whose content is its own name. */
async function keyOf(dir) {
  if (!existsSync(dir)) return null;
  for (const name of (await readdir(dir)).sort()) {
    if (!KEY_NAME.test(name)) continue;
    const key = name.slice(0, -'.txt'.length);
    if ((await readFile(join(dir, name), 'utf8')).trim() === key) return key;
  }
  return null;
}

/** The page URLs in a build's sitemap. */
async function pagesOf(dir) {
  const file = join(dir, 'sitemap.xml');
  if (!existsSync(file)) return [];
  const xml = await readFile(file, 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replaceAll('&amp;', '&'));
}

/** The file in a build that serves a page URL. */
function fileOf(dir, url) {
  const path = decodeURIComponent(new URL(url).pathname);
  return join(dir, path.endsWith('/') ? `${path}index.html` : path);
}

const bytesOf = async (file) => (existsSync(file) ? readFile(file) : null);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** True when the live site serves `url` byte for byte as `body`, or answers 404 when `body` is null. */
async function isLive(url, body) {
  try {
    const res = await fetch(url, { redirect: 'manual', cache: 'no-store' });
    if (body === null) return res.status === 404;
    return res.status === 200 && Buffer.from(await res.arrayBuffer()).equals(body);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- what changed

const key = await keyOf(afterDir);
if (!key) {
  console.error(`No IndexNow key file in ${afterDir}: expected one <key>.txt at the root.`);
  process.exit(1);
}
const after = await pagesOf(afterDir);
if (!after.length) {
  console.error(`No pages in ${afterDir}/sitemap.xml.`);
  process.exit(1);
}
const host = new URL(after[0]).host;
const keyLocation = `https://${host}/${key}.txt`;
const before = await pagesOf(beforeDir);
const sendAll = (await keyOf(beforeDir)) !== key;

// url -> the bytes the live site must serve, or null for a page that must be gone (404).
const expected = new Map();
for (const url of after) {
  const body = await readFile(fileOf(afterDir, url));
  const old = sendAll ? null : await bytesOf(fileOf(beforeDir, url));
  if (sendAll || !old?.equals(body)) expected.set(url, body);
}
for (const url of before) if (!after.includes(url)) expected.set(url, null);

if (sendAll) console.log(`The key is new in this build, so every page in the sitemap is sent (${after.length}).`);
if (!expected.size) {
  console.log('Nothing to send: no page was added, changed or removed.');
  process.exit(0);
}
console.log(`${expected.size} page(s) to send:`);
for (const [url, body] of expected) console.log(`  ${body === null ? 'removed' : 'new or changed'}  ${url}`);

const keyBody = await readFile(join(afterDir, `${key}.txt`));

if (dryRun) {
  console.log('\nDry run: nothing is sent. Live now (the same bytes as this build, or 404 for a removed page):');
  console.log(`  ${(await isLive(keyLocation, keyBody)) ? 'yes' : 'no '}  ${keyLocation}`);
  for (const [url, body] of expected) console.log(`  ${(await isLive(url, body)) ? 'yes' : 'no '}  ${url}`);
  console.log(`\nWould POST to ${ENDPOINT}:`);
  console.log(JSON.stringify({ host, key, keyLocation, urlList: [...expected.keys()] }, null, 2));
  process.exit(0);
}

// ---------------------------------------------------------------- wait for the deploy

console.log(`\nWaiting for the live site to serve this build (up to ${WAIT_MS / 60_000} minutes)...`);
const pending = new Map(expected);
const deadline = Date.now() + WAIT_MS;
let keyLive = false;
for (;;) {
  keyLive ||= await isLive(keyLocation, keyBody);
  for (const [url, body] of pending) if (await isLive(url, body)) pending.delete(url);
  if ((keyLive && !pending.size) || Date.now() > deadline) break;
  await sleep(POLL_MS);
}

if (!keyLive) {
  console.error(`${keyLocation} isn't live, so search engines can't check the key. Nothing sent. Did the Cloudflare deploy fail?`);
  process.exit(1);
}
const live = [...expected.keys()].filter((url) => !pending.has(url));
for (const url of pending.keys()) console.warn(`warn: not live as built after ${WAIT_MS / 60_000} minutes, not sent: ${url}`);
if (!live.length) {
  console.error('No page went live as built. Nothing sent. Did the Cloudflare deploy fail?');
  process.exit(1);
}

// ---------------------------------------------------------------- send

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation, urlList: live }),
});
console.log(`Sent ${live.length} URL(s). IndexNow answered ${res.status}: ${ANSWERS[res.status] ?? res.statusText}.`);
if (res.status !== 200 && res.status !== 202) process.exit(1);
