import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RESULT_MARKER,
  TOOL_PATH,
  VALUE_MARKER,
  clean,
  describeOffer,
  durationText,
  fromAtomic,
  matchPayTo,
  normalizeTxt,
  parsePayToRecords,
  readPaymentRequired,
  renderResult,
  validateTarget,
} from '../lib/seller-check.mjs';
import { check, onRequestGet } from '../functions/tools/check-a-seller/index.js';

const PAYEE = '0x209693Bc6afc0C5328bA36FaF03C514EF312287C';
const OTHER = '0x1111111111111111111111111111111111111111';
const USDC_SEPOLIA = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
const offer = (over = {}) => ({ scheme: 'exact', network: 'eip155:84532', amount: '10000', asset: USDC_SEPOLIA, payTo: PAYEE, maxTimeoutSeconds: 60, extra: { name: 'USDC', version: '2' }, ...over });
const v2 = (accepts, more = {}) => ({ x402Version: 2, resource: { url: 'https://api.example.com/r', description: 'A report' }, accepts, ...more });
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64');

test('only an https address on a public host name is fetched', () => {
  assert.equal(validateTarget('https://api.example.com/report?x=1#frag').url, 'https://api.example.com/report?x=1');
  assert.equal(validateTarget('  https://API.Example.com/  ').host, 'api.example.com');
  const refused = {
    '': 'empty',
    'http://api.example.com/': 'not_https',
    'ftp://api.example.com/': 'not_https',
    'javascript:alert(1)': 'not_https',
    'https://user:pw@api.example.com/': 'has_credentials',
    'https://api.example.com:8443/': 'port',
    'https://127.0.0.1/': 'ip_address',
    'https://2130706433/': 'ip_address',
    'https://0x7f.0.0.1/': 'ip_address',
    'https://[::1]/': 'ip_address',
    'https://169.254.169.254/latest/meta-data/': 'ip_address',
    'https://localhost/': 'not_public',
    'https://intranet/': 'not_public',
    'https://db.internal/': 'not_public',
    'https://printer.local/': 'not_public',
    'https://x.onion/': 'not_public',
    'not a url': 'not_a_url',
    'https://exa mple.com/': 'not_a_url',
  };
  for (const [input, reason] of Object.entries(refused)) assert.equal(validateTarget(input).reason, reason, input);
  assert.equal(validateTarget(`https://example.com/${'a'.repeat(2100)}`).reason, 'too_long');
});

test('a version 2 request is read from the header, a version 1 request from the body', () => {
  const two = readPaymentRequired({ status: 402, header: b64(v2([offer()])), body: '{}' });
  assert.deepEqual([two.found, two.source, two.version, two.accepts.length], [true, 'header', 2, 1]);
  const one = readPaymentRequired({ status: 402, header: null, body: JSON.stringify({ x402Version: 1, accepts: [offer({ network: 'base-sepolia', amount: undefined, maxAmountRequired: '10000' })] }) });
  assert.deepEqual([one.found, one.source, one.version], [true, 'body', 1]);
  assert.equal(describeOffer(one.accepts[0]).amount, '0.01');
  assert.equal(describeOffer(one.accepts[0]).network, 'eip155:84532');
});

test('an ordinary page, broken JSON and a broken header are "no payment request", never an error', () => {
  assert.equal(readPaymentRequired({ status: 200, header: null, body: '<html>hello</html>' }).found, false);
  assert.equal(readPaymentRequired({ status: 402, header: null, body: '{"accepts": "no"}' }).found, false);
  const bad = readPaymentRequired({ status: 402, header: '!!!not base64!!!', body: '' });
  assert.deepEqual([bad.found, bad.problems], [false, ['header_unreadable']]);
  const many = readPaymentRequired({ status: 402, header: b64(v2(Array.from({ length: 30 }, () => offer()))), body: '' });
  assert.deepEqual([many.total, many.accepts.length], [30, 8]);
});

test('a token is called USDC only when its address is the published one for that network', () => {
  assert.equal(describeOffer(offer()).isUsdc, true);
  assert.equal(describeOffer(offer({ asset: USDC_SEPOLIA.toLowerCase() })).isUsdc, true);
  // The Base Sepolia address on Base is not Base's USDC, whatever the seller calls it.
  const fake = describeOffer(offer({ network: 'eip155:8453' }));
  assert.deepEqual([fake.isUsdc, fake.amount, fake.tokenNameBySeller, fake.amountAtomic], [false, null, 'USDC', '10000']);
  assert.equal(describeOffer(offer({ network: 'eip155:999999' })).networkName, null);
  // Algorand names a token by asset number; Circle's USDC there is 31566704.
  const algo = describeOffer(offer({ network: 'algorand:wGHE2Pwdvd7S12BL5FaOP20EGYesN73k', asset: '31566704', payTo: 'N6PN2Z6Q2JZV6SKWRN7WO334NPUBEPDPBABOZTRRVN5GAPKQGDZQ6VWW6Q' }));
  assert.deepEqual([algo.isUsdc, algo.amount, algo.networkName], [true, '0.01', 'Algorand']);
  assert.equal(describeOffer(offer({ network: 'algorand:wGHE2Pwdvd7S12BL5FaOP20EGYesN73k', asset: '31566705' })).isUsdc, false);
  assert.equal(describeOffer(offer()).testNetwork, true);
});

test('amounts and durations', () => {
  assert.deepEqual(['10000', '1', '1000000', '1234567890', '0'].map((a) => fromAtomic(a, 6)), ['0.01', '0.000001', '1', '1,234.56789', '0']);
  assert.equal(fromAtomic('1e6', 6), null);
  assert.equal(fromAtomic(10000, 6), null);
  assert.deepEqual([60, 300, 7200, 2592000].map(durationText), ['60 seconds', '5 minutes', '2 hours', '30 days']);
});

test('the hold: deadlines against the time of the check, and the fee bounds', () => {
  const now = 1_800_000_000;
  const hold = describeOffer(offer({ scheme: 'auth-capture', extra: { captureDeadline: now + 600, refundDeadline: now + 7 * 86400, minFeeBps: 100, maxFeeBps: 250, feeRecipient: OTHER, authCaptureEscrow: OTHER } }), now).hold;
  assert.deepEqual([hold.flow, hold.capture.in, hold.refund.in, hold.minFeeBps, hold.maxFeeBps, hold.capture.past], ['escrow', '10 minutes', '7 days', 100, 250, false]);
  assert.equal(describeOffer(offer({ scheme: 'auth-capture', extra: { captureDeadline: now - 5 } }), now).hold.capture.past, true);
  // A deadline that isn't a Unix time, or a fee outside 0 to 100%, is "not given", never shown as a number.
  const odd = describeOffer(offer({ scheme: 'auth-capture', extra: { captureDeadline: 'soon', maxFeeBps: 99999 } }), now).hold;
  assert.deepEqual([odd.capture, odd.maxFeeBps], [undefined, null]);
  assert.equal(describeOffer(offer()).hold, null);
});

test('TXT answers are read the same whether the resolver quotes them or not', () => {
  assert.equal(normalizeTxt('"v=x402payto1; a=0xabc"'), 'v=x402payto1; a=0xabc');
  assert.equal(normalizeTxt('"v=x402payto1; " "a=0xabc"'), 'v=x402payto1; a=0xabc');
  assert.equal(normalizeTxt('v=x402payto1; a=0xabc'), 'v=x402payto1; a=0xabc');
});

test('payout records: match, differs, not published', () => {
  const rec = (s) => parsePayToRecords([s]);
  assert.equal(matchPayTo(PAYEE, 'eip155:84532', rec(`v=x402payto1; a=${PAYEE.toLowerCase()}`)).outcome, 'match');
  assert.equal(matchPayTo(PAYEE, 'eip155:84532', rec(`V = x402payto1 ;  A = ${PAYEE} `)).outcome, 'match');
  assert.equal(matchPayTo(PAYEE, 'eip155:84532', rec(`v=x402payto1; a=${OTHER}`)).outcome, 'differs');
  assert.equal(matchPayTo(PAYEE, 'eip155:84532', []).outcome, 'not_published');
  // Not payout records at all.
  assert.equal(matchPayTo(PAYEE, 'eip155:84532', parsePayToRecords(['v=spf1 -all', 'hello', `v=x402payto2; a=${OTHER}`])).outcome, 'not_published');
});

test('a record for another network or another chain family never vouches, and never accuses', () => {
  const base = parsePayToRecords([`v=x402payto1; a=${PAYEE}; c=eip155:8453`]);
  assert.equal(matchPayTo(PAYEE, 'eip155:8453', base).outcome, 'match');
  assert.equal(matchPayTo(PAYEE, 'eip155:84532', base).outcome, 'not_published');
  assert.equal(matchPayTo(OTHER, 'eip155:84532', base).outcome, 'not_published');
  const solana = parsePayToRecords(['v=x402payto1; a=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v; n=solana']);
  assert.equal(matchPayTo(PAYEE, 'eip155:8453', solana).outcome, 'not_published');
  assert.equal(matchPayTo('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp', solana).outcome, 'match');
  // Addresses that aren't 0x addresses are compared exactly.
  assert.equal(matchPayTo('epjfwdd5aufqssqem2qn1xzybapc8g4wegGkZwyTDt1v', 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp', solana).outcome, 'differs');
});

test('a malformed payout record is counted and never decides', () => {
  const twice = parsePayToRecords([`v=x402payto1; a=${PAYEE}; a=${OTHER}`]);
  assert.deepEqual(twice, [{ malformed: true }]);
  assert.deepEqual(matchPayTo(PAYEE, 'eip155:8453', twice), { outcome: 'not_published', listed: 0, malformed: 1 });
  assert.deepEqual(parsePayToRecords(['v=x402payto1; a=hello']), [{ malformed: true }]);
  assert.deepEqual(parsePayToRecords(['v=x402payto1; a=hello; n=eip155']), [{ malformed: true }]);
  assert.deepEqual(parsePayToRecords([`v=x402payto1; a=${PAYEE}; n=solana; c=eip155:8453`]), [{ malformed: true }]);
  const mixed = parsePayToRecords([`v=x402payto1; a=${PAYEE}`, 'v=x402payto1; a=']);
  assert.deepEqual([matchPayTo(PAYEE, 'eip155:8453', mixed).outcome, matchPayTo(PAYEE, 'eip155:8453', mixed).malformed], ['match', 1]);
});

test("a seller's text can't put markup or control characters on the page", () => {
  assert.equal(clean('a\u0000b\u202ec\n\nd'), 'a b c d');
  assert.equal(clean('x'.repeat(500)).length, 201);
  const evil = '"><script>alert(1)</script><img src=x onerror=alert(1)>';
  const html = renderResult({
    url: 'https://api.example.com/r',
    host: 'api.example.com',
    checkedAt: '2026-12-29 16:00 UTC',
    now: 1_800_000_000,
    status: 402,
    request: readPaymentRequired({ status: 402, header: b64(v2([offer({ scheme: evil, network: evil, asset: evil, payTo: evil, extra: { name: evil } })], { resource: { description: evil } })), body: '' }),
    dns: [{ outcome: 'not_published', listed: 0, malformed: 0 }],
  });
  assert.ok(!/<script|<img|onerror=alert\(1\)>/.test(html), html);
  assert.ok(html.includes('&lt;script&gt;'));
});

test('a network the page cannot name stays out of the heading and shows in the terms', () => {
  const html = renderResult({ url: 'https://api.example.com/r', host: 'api.example.com', checkedAt: '2026-12-29 16:00 UTC', now: 1_800_000_000, status: 402, request: readPaymentRequired({ status: 402, header: b64(v2([offer({ network: 'somechain:averyveryverylongnetworkidentifier0123456789' })])), body: '' }), dns: [null] });
  assert.match(html, /<h3 class="terms-summary">Asks for 10000 units of a token this page can&#39;t name on a network this page can&#39;t name, paid at once\.<\/h3>/);
  assert.match(html, /<code>somechain:averyveryverylongnetworkidentifier0123456789<\/code>/);
});

test('the result states facts and gives no verdict', () => {
  const report = (dns) =>
    renderResult({ url: 'https://api.example.com/r', host: 'api.example.com', checkedAt: '2026-12-29 16:00 UTC', now: 1_800_000_000, status: 402, request: readPaymentRequired({ status: 402, header: b64(v2([offer()])), body: '' }), dns: [dns] });
  const match = report({ outcome: 'match', listed: 1, malformed: 0 });
  assert.match(match, /0\.01 USDC/);
  assert.match(match, /<span class="mark mark-match">Listed<\/span>/);
  assert.match(match, /_x402-payto\.api\.example\.com/);
  assert.match(match, /Up to <strong>60 seconds<\/strong>/);
  assert.match(match, /Asks for 0\.01 USDC on Base Sepolia, a test network, paid at once\./);
  assert.match(report({ outcome: 'differs', listed: 2, malformed: 0 }), /lists 2 addresses for this network, and this is not one of them/);
  assert.match(report({ outcome: 'not_published', listed: 0, malformed: 1 }), /Nothing published<.*One record there breaks/s);
  assert.match(report({ outcome: 'lookup_failed' }), /lookup at .* failed, so this was not checked/);
  for (const html of [match, report({ outcome: 'differs', listed: 1, malformed: 0 })]) {
    assert.ok(!/\b(safe|unsafe|scam|fraud|trust(ed|worthy)?|risky|score|rating|legit)\b/i.test(html), html);
  }
});

// ---- The function, with a fake network. ----

const json = (obj, init = {}) => new Response(JSON.stringify(obj), { headers: { 'Content-Type': 'application/json' }, ...init });
function fakeNet({ seller, dns }) {
  const calls = [];
  const fetcher = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).startsWith('https://cloudflare-dns.com/dns-query')) return dns();
    return seller();
  };
  return { calls, fetcher };
}

test('one GET to the seller, no payment header, no redirect followed; then one DNS question', async () => {
  const net = fakeNet({
    seller: () => new Response('{}', { status: 402, headers: { 'PAYMENT-REQUIRED': b64(v2([offer()])) } }),
    dns: () => json({ Status: 0, Answer: [{ name: '_x402-payto.api.example.com', type: 16, data: `"v=x402payto1; a=${PAYEE}"` }] }),
  });
  const report = await check('https://api.example.com/r', { fetcher: net.fetcher, now: 1_800_000_000_000 });
  assert.equal(net.calls.length, 2);
  const [first, second] = net.calls;
  assert.equal(first.url, 'https://api.example.com/r');
  assert.deepEqual([first.init.method, first.init.redirect], ['GET', 'manual']);
  assert.deepEqual(Object.keys(first.init.headers).sort(), ['Accept', 'User-Agent']);
  assert.match(second.url, /name=_x402-payto\.api\.example\.com&type=TXT$/);
  assert.deepEqual(report.dns, [{ outcome: 'match', listed: 1, malformed: 0 }]);
});

test('DNS: no such name is "not published"; a server failure or a broken answer is "lookup failed"', async () => {
  const seller = () => new Response('{}', { status: 402, headers: { 'PAYMENT-REQUIRED': b64(v2([offer()])) } });
  const outcome = async (dns) => (await check('https://api.example.com/r', { fetcher: fakeNet({ seller, dns }).fetcher })).dns[0].outcome;
  assert.equal(await outcome(() => json({ Status: 3 })), 'not_published');
  assert.equal(await outcome(() => json({ Status: 0 })), 'not_published');
  assert.equal(await outcome(() => json({ Status: 2 })), 'lookup_failed');
  assert.equal(await outcome(() => new Response('oops', { status: 500 })), 'lookup_failed');
  assert.equal(await outcome(() => new Response('not json')), 'lookup_failed');
  assert.equal(
    await outcome(() => {
      throw new Error('network');
    }),
    'lookup_failed',
  );
});

test('a refused address is never fetched; a page with no payment request asks DNS nothing', async () => {
  const none = fakeNet({ seller: () => new Response('nope'), dns: () => json({ Status: 0 }) });
  assert.deepEqual(await check('https://127.0.0.1/admin', { fetcher: none.fetcher }), { error: 'ip_address' });
  assert.equal(none.calls.length, 0);
  const plain = fakeNet({ seller: () => new Response('<html>hi</html>', { status: 200 }), dns: () => json({ Status: 0 }) });
  const report = await check('https://example.com/', { fetcher: plain.fetcher });
  assert.deepEqual([report.request.found, plain.calls.length, report.dns], [false, 1, undefined]);
});

test('a redirect is reported, not followed; a timeout and an oversized answer are said plainly', async () => {
  const moved = fakeNet({ seller: () => new Response(null, { status: 302, headers: { Location: 'https://elsewhere.example.net/x' } }), dns: () => json({ Status: 0 }) });
  const report = await check('https://example.com/', { fetcher: moved.fetcher });
  assert.deepEqual([report.status, report.redirect, moved.calls.length], [302, 'https://elsewhere.example.net/x', 1]);
  assert.match(renderResult(report), /redirect to <code>https:\/\/elsewhere\.example\.net\/x<\/code>, which this page doesn't follow/);
  const slow = async () => {
    throw Object.assign(new Error('late'), { name: 'TimeoutError' });
  };
  assert.equal((await check('https://example.com/', { fetcher: slow })).fetchError, 'timeout');
  const big = fakeNet({ seller: () => new Response('x'.repeat(70 * 1024), { status: 402 }), dns: () => json({ Status: 0 }) });
  assert.equal((await check('https://example.com/', { fetcher: big.fetcher })).fetchError, 'too_large');
  // A large ordinary page is "no payment request", not an error.
  const page = fakeNet({ seller: () => new Response('x'.repeat(70 * 1024), { status: 200 }), dns: () => json({ Status: 0 }) });
  const ordinary = await check('https://example.com/', { fetcher: page.fetcher });
  assert.deepEqual([ordinary.fetchError, ordinary.request.found, ordinary.status], [undefined, false, 200]);
});

test('the page: the shell with no address, the result and the pasted address with one', async () => {
  const shell = `<html><form><input name="u" ${VALUE_MARKER}></form>${RESULT_MARKER}</html>`;
  const env = { ASSETS: { fetch: async () => new Response(shell) } };
  const empty = await onRequestGet({ request: new Request(`https://andriibarabash.com${TOOL_PATH}`), env });
  assert.equal(await empty.text(), shell);
  assert.match(empty.headers.get('Content-Security-Policy'), /script-src 'none'.*form-action 'self'/);
  assert.equal(empty.headers.get('X-Robots-Tag'), null);

  const bad = await onRequestGet({ request: new Request(`https://andriibarabash.com${TOOL_PATH}?u=${encodeURIComponent('http://example.com/"><b>x')}`), env });
  const html = await bad.text();
  assert.match(html, /This page only reads https:\/\/ addresses/);
  assert.ok(html.includes('value="http://example.com/&quot;&gt;&lt;b&gt;x"'), html);
  assert.ok(!html.includes('<b>x'));
  assert.deepEqual([bad.headers.get('X-Robots-Tag'), bad.headers.get('Cache-Control')], ['noindex', 'no-store']);

  const slashless = await onRequestGet({ request: new Request('https://andriibarabash.com/tools/check-a-seller?u=x'), env });
  assert.deepEqual([slashless.status, slashless.headers.get('Location')], [301, `https://andriibarabash.com${TOOL_PATH}?u=x`]);
});

test('what was read is said once above the terms, and each way to pay carries no head of its own', () => {
  const report = { url: 'https://api.example.com/r', host: 'api.example.com', checkedAt: '2026-12-29 16:00 UTC', now: 1_800_000_000, status: 402, request: readPaymentRequired({ status: 402, header: b64(v2([offer(), offer({ network: 'eip155:84532' })])), body: '' }), dns: [null, null] };
  const html = renderResult(report);
  assert.equal(html.split('Nothing was paid and nothing was signed.').length - 1, 1);
  assert.equal(html.split('2026-12-29 16:00 UTC').length - 1, 1);
  assert.ok(html.indexOf('Nothing was paid') < html.indexOf('Way to pay 1 of 2'), 'the lead comes before the first sheet');
  assert.ok(!html.includes('terms-head'), 'no sheet repeats the host and the time');
});

test('the built page shows a made-up example, and the function removes it before it shows a real result', async () => {
  const { EXAMPLE_START, EXAMPLE_END, RESULT_MARKER, stripExample } = await import('../lib/seller-check.mjs');
  const example = renderResult({ url: 'https://api.example.com/report', host: 'api.example.com', checkedAt: '', now: 1_800_000_000, status: 402, request: readPaymentRequired({ status: 402, header: b64(v2([offer()])), body: '' }), dns: [{ outcome: 'not_published', listed: 0, malformed: 0 }] }, { example: true });
  assert.match(example, /What a result looks like/);
  assert.match(example, /An example with a made-up seller/);
  assert.ok(!example.includes('Nothing was paid and nothing was signed.'), 'the example claims no real read');
  const shell = `<main>form ${RESULT_MARKER}\n${EXAMPLE_START}\n${example}\n${EXAMPLE_END}\n<h2>How to read</h2></main>`;
  const served = stripExample(shell).replace(RESULT_MARKER, '<section>real</section>');
  assert.ok(!served.includes('made-up seller') && !served.includes(EXAMPLE_START) && served.includes('<section>real</section>') && served.includes('How to read'));
  assert.equal(stripExample('<main>no marks</main>'), '<main>no marks</main>');
});
