// "Check a seller before your agent pays", the one page on this site that a server writes.
//
// A Cloudflare Pages Function. The build makes the page itself (form, explanation, site
// shell) as a static file; this function fetches the seller's address once, reads its
// x402 payment request, asks DNS for the seller's payout record, and puts the result
// into that page. No JavaScript reaches the browser. The rules are in lib/seller-check.mjs.
//
// What it will fetch: one https address on a public host name, standard port, GET, no
// redirects followed, 5 seconds, 64 KB. It sends no payment header and signs nothing.

import { LIMITS, RESULT_MARKER, TOOL_PATH, VALUE_MARKER, stripExample, canonicalNetwork, matchPayTo, normalizeTxt, parsePayToRecords, payToName, readPaymentRequired, renderResult, validateTarget } from '../../../lib/seller-check.mjs';

const CSP = "default-src 'self'; img-src 'self' data:; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const USER_AGENT = 'andriibarabash.com seller check (+https://andriibarabash.com/tools/check-a-seller/)';
const DOH = 'https://cloudflare-dns.com/dns-query';

const escAttr = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function page(html, { result = false, status = 200 } = {}) {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': CSP,
      'Strict-Transport-Security': 'max-age=31536000',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      // A result is about one seller at one moment: not for search engines, not for caches.
      ...(result ? { 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' } : { 'Cache-Control': 'public, max-age=300' }),
    },
  });
}

/** Read at most `limit` bytes of a body as text. Returns null when the body is larger. */
async function readCapped(response, limit) {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder('utf-8').decode(all);
}

async function fetchSeller(url, fetcher) {
  let response;
  try {
    response = await fetcher(url, {
      method: 'GET',
      redirect: 'manual',
      headers: { Accept: 'application/json, */*;q=0.5', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(LIMITS.timeoutMs),
    });
  } catch (err) {
    return { fetchError: err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'timeout' : 'unreachable' };
  }
  const header = response.headers.get('PAYMENT-REQUIRED');
  if (header && header.length > LIMITS.headerBytes) return { fetchError: 'too_large' };
  const location = response.status >= 300 && response.status < 400 ? response.headers.get('Location') : null;
  let body = '';
  try {
    body = await readCapped(response, LIMITS.bodyBytes);
  } catch {
    body = '';
  }
  if (body === null) {
    // A large body can still be a version 2 seller: the request is in the header.
    // An ordinary large page (any status but 402) is simply not a payment request.
    if (!header && response.status === 402) return { fetchError: 'too_large' };
    body = '';
  }
  return { status: response.status, header, body, redirect: location };
}

/** The seller's payout records, or { failed: true } when DNS gave no clean answer. */
async function lookupPayTo(host, fetcher) {
  try {
    const response = await fetcher(`${DOH}?name=${encodeURIComponent(payToName(host))}&type=TXT`, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(LIMITS.timeoutMs),
    });
    if (!response.ok) return { failed: true };
    const answer = await response.json();
    // 0 is an answer (possibly empty), 3 is "no such name". Anything else is a failure, never "nothing published".
    if (answer.Status === 3) return { records: [] };
    if (answer.Status !== 0) return { failed: true };
    const strings = (answer.Answer ?? []).filter((a) => a.type === 16).map((a) => normalizeTxt(a.data));
    return { records: parsePayToRecords(strings) };
  } catch {
    return { failed: true };
  }
}

export async function check(input, { fetcher = fetch, now = Date.now() } = {}) {
  const target = validateTarget(input);
  if (!target.ok) return { error: target.reason };
  const checkedAt = `${new Date(now).toISOString().replace('T', ' ').replace(/:\d\d\.\d+Z$/, '')} UTC`;
  const base = { url: target.url, host: target.host, checkedAt, now: Math.floor(now / 1000) };
  const seller = await fetchSeller(target.url, fetcher);
  if (seller.fetchError) return { ...base, fetchError: seller.fetchError };
  const request = readPaymentRequired(seller);
  const report = { ...base, status: seller.status, redirect: seller.redirect ? String(seller.redirect).slice(0, 500) : null, request };
  if (request.found && request.accepts.some((a) => typeof a.payTo === 'string' && a.payTo)) {
    const dns = await lookupPayTo(target.host, fetcher);
    report.dns = request.accepts.map((a) => {
      if (typeof a.payTo !== 'string' || !a.payTo) return null;
      if (dns.failed) return { outcome: 'lookup_failed' };
      return matchPayTo(a.payTo, canonicalNetwork(a.network), dns.records);
    });
  }
  return report;
}

export async function onRequestGet({ request, env }) {
  const here = new URL(request.url);
  // One address for the page, with the trailing slash every page on this site has.
  if (here.pathname !== TOOL_PATH) return Response.redirect(new URL(TOOL_PATH + here.search, here).toString(), 301);
  const shellResponse = await env.ASSETS.fetch(new Request(new URL(TOOL_PATH, here), { headers: { Accept: 'text/html' } }));
  if (!shellResponse.ok) return new Response('This page is not available right now.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const shell = await shellResponse.text();
  const input = here.searchParams.get('u');
  if (input === null) return page(shell);
  const report = await check(input);
  const html = stripExample(shell).replace(RESULT_MARKER, renderResult(report)).replace(VALUE_MARKER, `value="${escAttr(input.slice(0, LIMITS.urlLength))}"`);
  return page(html, { result: true });
}

// Anything but GET and HEAD gets a plain refusal: the page takes no posted data.
export async function onRequest({ request, next }) {
  if (request.method === 'GET' || request.method === 'HEAD') return next();
  return new Response('Method not allowed.', { status: 405, headers: { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' } });
}
