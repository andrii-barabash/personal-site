// "Check a seller before your agent pays": the rules, with no network and no host API.
//
// Everything here takes plain values and returns plain values, so node:test can
// run it and the Cloudflare function (functions/tools/check-a-seller/index.js)
// only does the fetching. Written for this site from the public documents:
//   - x402 specification v2 and v1 (PaymentRequired, PaymentRequirements)
//   - x402 "Scheme: auth-capture" on EVM (the hold's deadlines and fee bounds)
//   - Ben McAlilly's "x402 Payout Proofs" draft (the _x402-payto TXT record)
//
// The page reports what a seller's payment request says. It gives no verdict,
// no score and no ranking: every line is a fact read from the request or from DNS.

export const TOOL_PATH = '/tools/check-a-seller/';
export const RESULT_MARKER = '<!--seller-check:result-->';
export const VALUE_MARKER = 'data-seller-check-value=""';
// The built page shows a made-up example between these two marks; the function removes it
// when it has a result of its own to show.
export const EXAMPLE_START = '<!--seller-check:example-->';
export const EXAMPLE_END = '<!--/seller-check:example-->';
export const stripExample = (html) => { const a = html.indexOf(EXAMPLE_START); const b = html.indexOf(EXAMPLE_END); return a === -1 || b === -1 || b < a ? html : html.slice(0, a) + html.slice(b + EXAMPLE_END.length); };

export const LIMITS = {
  urlLength: 2000,
  bodyBytes: 64 * 1024,
  headerBytes: 16 * 1024,
  timeoutMs: 5000,
  offers: 8,
  textLength: 200,
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Text from a seller is shown, never trusted: one line, printable, cut to a fixed length. */
export function clean(value, max = LIMITS.textLength) {
  if (value === null || value === undefined) return '';
  const text = String(typeof value === 'object' ? JSON.stringify(value) : value)
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// Names that never belong to a public seller. A request to one of them is refused before any fetch.
const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.intranet', '.lan', '.home', '.corp', '.test', '.example', '.invalid', '.onion', '.arpa'];

/**
 * Is this an address the page will fetch? https only, a public host name, the default port,
 * no user name or password. Returns { ok, url, host } or { ok: false, reason }.
 */
export function validateTarget(input) {
  const raw = typeof input === 'string' ? input.trim() : '';
  if (!raw) return { ok: false, reason: 'empty' };
  if (raw.length > LIMITS.urlLength) return { ok: false, reason: 'too_long' };
  if (/[\u0000-\u0020\u007f-\uffff]/.test(raw)) return { ok: false, reason: 'not_a_url' };
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: 'not_a_url' };
  }
  if (url.protocol !== 'https:') return { ok: false, reason: 'not_https' };
  if (url.username || url.password) return { ok: false, reason: 'has_credentials' };
  if (url.port && url.port !== '443') return { ok: false, reason: 'port' };
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  // An IP address in any spelling: IPv6 in brackets, dotted or single-number IPv4, hex or octal parts.
  if (host.startsWith('[') || /^[0-9.]+$/.test(host) || /^0x[0-9a-f]+$/i.test(host) || host.split('.').every((p) => /^(0x[0-9a-f]+|\d+)$/i.test(p))) {
    return { ok: false, reason: 'ip_address' };
  }
  if (!host.includes('.') || host === 'localhost' || BLOCKED_SUFFIXES.some((s) => host.endsWith(s))) return { ok: false, reason: 'not_public' };
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host) || host.length > 253) return { ok: false, reason: 'not_a_url' };
  url.hash = '';
  return { ok: true, url: url.toString(), host };
}

export const REASON_TEXT = {
  empty: 'Paste the address of a paid API to check.',
  too_long: 'That address is too long for this page.',
  not_a_url: "That isn't an address this page can read. It should start with https:// and name a public site.",
  not_https: 'This page only reads https:// addresses.',
  has_credentials: "This page doesn't read addresses that carry a user name or password.",
  port: 'This page only reads the standard https port.',
  ip_address: "This page reads site names, not IP addresses.",
  not_public: "That name isn't a public site.",
};

function decodeBase64Json(value) {
  try {
    const bytes = Uint8Array.from(atob(value.trim()), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

/**
 * Find the x402 payment request in a response.
 * Version 2 carries it base64-encoded in the PAYMENT-REQUIRED header; version 1 in the JSON body.
 * Returns { found, version, source, accepts, resource, problems }.
 */
export function readPaymentRequired({ status, header, body }) {
  const problems = [];
  let doc = null;
  let source = null;
  if (header) {
    doc = decodeBase64Json(header);
    if (doc) source = 'header';
    else problems.push('header_unreadable');
  }
  if (!doc && body) {
    try {
      const parsed = JSON.parse(body);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.accepts)) {
        doc = parsed;
        source = 'body';
      }
    } catch {
      // Not JSON: an ordinary page.
    }
  }
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.accepts)) return { found: false, status, problems };
  const accepts = doc.accepts.filter((a) => a && typeof a === 'object' && !Array.isArray(a));
  return {
    found: true,
    status,
    source,
    version: Number.isInteger(doc.x402Version) ? doc.x402Version : null,
    resource: doc.resource && typeof doc.resource === 'object' ? doc.resource : null,
    total: accepts.length,
    accepts: accepts.slice(0, LIMITS.offers),
    problems,
  };
}

// Networks this page can name. Anything else is shown as the seller wrote it.
const NETWORKS = {
  'eip155:8453': { name: 'Base', family: 'eip155' },
  'eip155:84532': { name: 'Base Sepolia', family: 'eip155', test: true },
  'eip155:1': { name: 'Ethereum', family: 'eip155' },
  'eip155:11155111': { name: 'Ethereum Sepolia', family: 'eip155', test: true },
  'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp': { name: 'Solana', family: 'solana' },
  'solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1': { name: 'Solana Devnet', family: 'solana', test: true },
  'algorand:wGHE2Pwdvd7S12BL5FaOP20EGYesN73k': { name: 'Algorand', family: 'algorand' },
};
// Version 1 used short names in place of chain IDs.
const V1_NETWORKS = { base: 'eip155:8453', 'base-sepolia': 'eip155:84532', ethereum: 'eip155:1', solana: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp', 'solana-devnet': 'solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1' };

// USDC, by the addresses Circle publishes (developers.circle.com/stablecoins/usdc-contract-addresses).
// A token is named here only when its address is on that list for that network.
const USDC = {
  'eip155:8453': '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
  'eip155:84532': '0x036cbd53842c5426634e7929541ec2318f3dcf7e',
  'eip155:1': '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
  'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  // On Algorand a token is an asset ID, not an address.
  'algorand:wGHE2Pwdvd7S12BL5FaOP20EGYesN73k': '31566704',
};

/** The CAIP-2 chain ID for a network, also when version 1 wrote a short name. */
export const canonicalNetwork = (n) => (typeof n === 'string' ? (V1_NETWORKS[n] ?? n) : '');

const isEvmAddress = (s) => typeof s === 'string' && /^0x[0-9a-fA-F]{40}$/.test(s);
const sameAddress = (a, b) => (isEvmAddress(a) && isEvmAddress(b) ? a.toLowerCase() === b.toLowerCase() : a === b);

/** "10000" atomic units with 6 decimals reads "0.01". Whole-number arithmetic on strings, so no rounding. */
export function fromAtomic(amount, decimals) {
  if (typeof amount !== 'string' || !/^\d{1,40}$/.test(amount)) return null;
  const padded = amount.padStart(decimals + 1, '0');
  const whole = padded.slice(0, padded.length - decimals).replace(/^0+(?=\d)/, '');
  const frac = padded.slice(padded.length - decimals).replace(/0+$/, '');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${frac ? `.${frac}` : ''}`;
}

export function durationText(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  const s = Math.round(seconds);
  const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (s < 120) return plural(s, 'second');
  if (s < 2 * 3600) return `${plural(Math.round(s / 60), 'minute')}`;
  if (s < 2 * 86400) return `${plural(Math.round(s / 3600), 'hour')}`;
  return `${plural(Math.round(s / 86400), 'day')}`;
}

const utcText = (unixSeconds) => `${new Date(unixSeconds * 1000).toISOString().replace('T', ' ').replace(/:\d\d\.\d+Z$/, '')} UTC`;
const isUnixTime = (n) => Number.isInteger(n) && n > 1_000_000_000 && n < 100_000_000_000;

/** One entry of `accepts`, as plain facts. `now` is Unix seconds, for the hold's deadlines. */
export function describeOffer(offer, now) {
  const rawNetwork = typeof offer.network === 'string' ? offer.network : '';
  const network = canonicalNetwork(rawNetwork);
  const known = NETWORKS[network] ?? null;
  const asset = typeof offer.asset === 'string' ? offer.asset : '';
  const usdc = USDC[network];
  const isUsdc = Boolean(usdc && asset && sameAddress(usdc, isEvmAddress(asset) ? asset.toLowerCase() : asset));
  const rawAmount = typeof offer.amount === 'string' ? offer.amount : typeof offer.maxAmountRequired === 'string' ? offer.maxAmountRequired : null;
  const extra = offer.extra && typeof offer.extra === 'object' && !Array.isArray(offer.extra) ? offer.extra : {};
  const scheme = typeof offer.scheme === 'string' ? offer.scheme : '';
  const timeout = Number.isFinite(offer.maxTimeoutSeconds) ? offer.maxTimeoutSeconds : null;

  const out = {
    scheme,
    network,
    rawNetwork,
    networkName: known?.name ?? null,
    family: known?.family ?? (network.includes(':') ? network.split(':')[0] : null),
    testNetwork: Boolean(known?.test),
    asset,
    isUsdc,
    tokenNameBySeller: typeof extra.name === 'string' ? extra.name : null,
    amountAtomic: rawAmount,
    amount: isUsdc ? fromAtomic(rawAmount, 6) : null,
    upTo: scheme === 'upto',
    payTo: typeof offer.payTo === 'string' ? offer.payTo : '',
    window: timeout,
    windowText: timeout === null ? null : durationText(timeout),
    hold: null,
  };

  if (scheme === 'auth-capture') {
    const flow = extra.paymentFlow === 'authorization' ? 'authorization' : 'escrow';
    const hold = { flow, escrow: typeof extra.authCaptureEscrow === 'string' ? extra.authCaptureEscrow : null };
    if (isUnixTime(extra.captureDeadline)) hold.capture = { at: utcText(extra.captureDeadline), in: now ? durationText(extra.captureDeadline - now) : null, past: now ? extra.captureDeadline <= now : false };
    if (isUnixTime(extra.refundDeadline)) hold.refund = { at: utcText(extra.refundDeadline), in: now ? durationText(extra.refundDeadline - now) : null, past: now ? extra.refundDeadline <= now : false };
    const bps = (n) => (Number.isInteger(n) && n >= 0 && n <= 10000 ? n : null);
    hold.minFeeBps = bps(extra.minFeeBps);
    hold.maxFeeBps = bps(extra.maxFeeBps);
    hold.feeRecipient = typeof extra.feeRecipient === 'string' ? extra.feeRecipient : null;
    out.hold = hold;
  }
  return out;
}

export const percentOfBps = (bps) => `${(bps / 100).toString()}%`;

/**
 * DNS-over-HTTPS prints TXT data either as quoted character strings or as bare text.
 * This returns the joined, unquoted text of one answer.
 */
export function normalizeTxt(data) {
  if (typeof data !== 'string') return '';
  const parts = [...data.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));
  return parts.length ? parts.join('') : data.trim();
}

/**
 * Read the payout records among a name's TXT strings (already normalized).
 * A record is `v=x402payto1; a=<address>` with optional `n` (chain family) and `c` (one network).
 * Records with another `v` are not payout records and are left out. A payout record that breaks
 * the draft's syntax is returned as { malformed: true }: it is reported and never counts.
 */
export function parsePayToRecords(strings) {
  const records = [];
  for (const text of strings) {
    const fields = new Map();
    let duplicate = false;
    for (const part of String(text).split(';')) {
      const i = part.indexOf('=');
      if (i < 0) continue;
      const key = part.slice(0, i).trim().toLowerCase();
      const value = part.slice(i + 1).trim();
      if (!key) continue;
      if (fields.has(key)) duplicate = true;
      fields.set(key, value);
    }
    if (fields.get('v') !== 'x402payto1') continue;
    const a = fields.get('a') ?? '';
    const n = fields.get('n') ?? null;
    const c = fields.get('c') ?? null;
    const base58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);
    let malformed = duplicate || !a;
    if (n !== null && !/^[-a-z0-9]{3,8}$/.test(n)) malformed = true;
    if (n === 'eip155' && !isEvmAddress(a)) malformed = true;
    if (c !== null && !/^[-a-z0-9]{3,8}:[-_a-zA-Z0-9]{1,32}$/.test(c)) malformed = true;
    if (c !== null && n !== null && c.split(':')[0] !== n) malformed = true;
    if (n === null && c === null && !isEvmAddress(a) && !base58) malformed = true;
    if (malformed) {
      records.push({ malformed: true });
      continue;
    }
    const family = c ? c.split(':')[0] : (n ?? (isEvmAddress(a) ? 'eip155' : null));
    records.push({ address: a, family, network: c });
  }
  return records;
}

/**
 * Does the seller's own DNS list the address its payment request names?
 *   match          a record for this network lists the address
 *   differs        records for this network exist, and none lists it
 *   not_published  no payout record applies to this network
 * `lookup_failed` is set by the caller when DNS gave no clean answer.
 * A record scoped to one network (`c`) counts only for that network. A record with a
 * family counts for that family. A record with neither counts for every network.
 */
export function matchPayTo(payTo, network, records) {
  const family = network && network.includes(':') ? network.split(':')[0] : null;
  const applies = records.filter((r) => {
    if (r.malformed) return false;
    if (r.network) return r.network === network;
    if (r.family) return family ? r.family === family : false;
    return true;
  });
  const malformed = records.filter((r) => r.malformed).length;
  if (!applies.length) return { outcome: 'not_published', listed: 0, malformed };
  return { outcome: applies.some((r) => sameAddress(r.address, payTo)) ? 'match' : 'differs', listed: applies.length, malformed };
}

export const payToName = (host) => `_x402-payto.${host}`;

// ---- The result, as HTML. Every value from the seller goes through esc(clean(...)). ----
//
// One sheet per way to pay, laid out like the terms a counterparty hands over: who asked and
// when, one sentence that says what is asked, then the terms in three groups. The only color
// is the small mark on the DNS answer.

const code = (value) => `<code>${esc(clean(value))}</code>`;
const term = (label, html) => `<div class="term"><dt>${esc(label)}</dt><dd>${html}</dd></div>`;
const group = (title, terms) => `<div class="terms-group">\n<h4>${esc(title)}</h4>\n<dl>\n${terms.join('\n')}\n</dl>\n</div>`;

const sheetHead = (report) =>
  `<header class="terms-head"><span class="terms-host">${esc(clean(report.host ?? '', 80))}</span><span class="terms-read">Read once, ${esc(report.checkedAt)}</span></header>`;
// A sheet with a way to pay carries no head of its own: the address and the time are said once, above the sheets.
const sheet = (report, body, head = true) => `<article class="terms">\n${head ? `${sheetHead(report)}\n` : ''}${body}\n</article>`;

const DNS_MARK = {
  match: ['match', 'Listed'],
  differs: ['differs', 'Not the listed address'],
  not_published: ['none', 'Nothing published'],
  lookup_failed: ['none', 'Not checked'],
};

function dnsHtml(dns, host) {
  const name = code(payToName(host));
  const [kind, label] = DNS_MARK[dns.outcome] ?? DNS_MARK.lookup_failed;
  const mark = `<span class="mark mark-${kind}">${esc(label)}</span>`;
  if (dns.outcome === 'lookup_failed') return `${mark} <span class="term-note">The DNS lookup at ${name} failed, so this was not checked.</span>`;
  const bad = dns.malformed ? ` ${dns.malformed === 1 ? 'One record there breaks' : `${dns.malformed} records there break`} the draft's format and ${dns.malformed === 1 ? 'was' : 'were'} not counted.` : '';
  if (dns.outcome === 'match') return `${mark} <span class="term-note">The seller's DNS at ${name} lists this address for this network.${bad}</span>`;
  if (dns.outcome === 'differs') {
    return `${mark} <span class="term-note">The seller's DNS at ${name} lists ${dns.listed === 1 ? 'one address' : `${dns.listed} addresses`} for this network, and this is not ${dns.listed === 1 ? 'it' : 'one of them'}.${bad}</span>`;
  }
  return `${mark} <span class="term-note">No payout record for this network at ${name}. Most sellers publish none, so this says nothing either way.${bad}</span>`;
}

/** One plain sentence for what the seller asks: the sheet's heading. */
function summaryOf(o) {
  // A network this page can't name stays out of the sentence: its ID is long and is in the terms below.
  const where = o.networkName ? `on ${o.networkName}${o.testNetwork ? ', a test network' : ''}` : o.rawNetwork ? 'on a network this page can\'t name' : 'on a network it doesn\'t name';
  const what = o.amount !== null ? `${o.amount} USDC` : o.amountAtomic !== null ? `${clean(o.amountAtomic, 24)} units of a token this page can't name` : 'an amount it doesn\'t give';
  if (o.scheme === 'exact') return `Asks for ${what} ${where}, paid at once.`;
  if (o.scheme === 'upto') return `Asks for up to ${what} ${where}.`;
  if (o.scheme === 'auth-capture') return o.hold?.flow === 'authorization' ? `Asks for ${what} ${where}, charged after it answers.` : `Asks for ${what} ${where}, held in escrow until the seller collects.`;
  return `Asks for ${what} ${where}, under a scheme this page doesn't know.`;
}

function offerHtml(report, o, dns, index, count) {
  const pay = [];
  const scheme = { exact: 'A fixed amount (scheme "exact")', upto: 'Up to an amount (scheme "upto")', 'auth-capture': 'A hold the seller can collect later (scheme "auth-capture")' }[o.scheme];
  const amountLabel = o.upTo ? 'Amount, at most' : 'Amount';
  if (o.amount !== null) pay.push(term(amountLabel, `<strong>${esc(o.amount)} USDC</strong> <span class="term-note">${code(o.amountAtomic)} in the token's smallest units</span>`));
  else if (o.amountAtomic !== null) pay.push(term(amountLabel, `${code(o.amountAtomic)} in the token's smallest units. <span class="term-note">This page can't turn that into a price without knowing the token.</span>`));
  else pay.push(term(amountLabel, 'Not given'));
  if (o.isUsdc) pay.push(term('Token', `USDC <span class="term-note">${code(o.asset)} is the ${o.family === 'algorand' ? 'asset number' : 'address'} Circle publishes for this network.</span>`));
  else if (o.asset) {
    const called = o.tokenNameBySeller ? ` The seller calls it ${code(o.tokenNameBySeller)}.` : '';
    pay.push(term('Token', `${code(o.asset)} <span class="term-note">${called} This page names a token only when its address is on Circle's published USDC list for the network, and this one isn't.</span>`));
  } else pay.push(term('Token', 'Not given'));
  const net = o.networkName ? `${esc(o.networkName)} <span class="term-note">${code(o.network)}${o.testNetwork ? '. A test network: its tokens have no value.' : ''}</span>` : o.rawNetwork ? code(o.rawNetwork) : 'Not given';
  pay.push(term('Network', net));
  pay.push(term('How it charges', scheme ? esc(scheme) : `Scheme ${code(o.scheme || 'not given')}, which this page doesn't know`));

  const who = [term('Pay to', o.payTo ? code(o.payTo) : 'Not given')];
  if (o.payTo && dns) who.push(term("Seller's DNS", dnsHtml(dns, report.host)));

  const agree = [];
  if (o.window !== null) agree.push(term('Signature valid for', `Up to <strong>${esc(o.windowText)}</strong> <span class="term-note">${code(String(o.window))} seconds. A payer may sign a shorter time.</span>`));
  else agree.push(term('Signature valid for', 'Not given'));
  if (o.hold) {
    const h = o.hold;
    if (h.flow === 'authorization') agree.push(term('Hold', 'None <span class="term-note">The seller charges after it answers, and can refund later.</span>'));
    else agree.push(term('Hold', 'In an escrow contract <span class="term-note">The seller can collect it, cancel it or refund it. If the seller does nothing, the payer can take it back after the capture deadline.</span>'));
    const when = (d) => (d ? `${esc(d.at)} <span class="term-note">${d.past ? 'Already past' : d.in ? `${esc(d.in)} from this check` : ''}</span>` : 'Not given');
    if (h.flow === 'escrow') agree.push(term('Capture deadline', when(h.capture)));
    agree.push(term('Refund deadline', when(h.refund)));
    if (h.maxFeeBps !== null) {
      const fee = h.maxFeeBps === 0 ? 'None' : h.minFeeBps !== null && h.minFeeBps !== h.maxFeeBps ? `Between ${percentOfBps(h.minFeeBps)} and ${percentOfBps(h.maxFeeBps)} of the amount` : `${percentOfBps(h.maxFeeBps)} of the amount`;
      agree.push(term('Fee from the payment', `${esc(fee)}${h.maxFeeBps && h.feeRecipient ? ` <span class="term-note">Paid to ${code(h.feeRecipient)}</span>` : ''}`));
    } else agree.push(term('Fee from the payment', 'Not given'));
    if (h.escrow) agree.push(term('Escrow contract', code(h.escrow)));
  }
  const way = count > 1 ? `<p class="terms-way">Way to pay ${index + 1} of ${count}</p>\n` : '';
  return sheet(report, `${way}<h3 class="terms-summary">${esc(summaryOf(o))}</h3>\n${group('What you pay', pay)}\n${group('Who gets it', who)}\n${group('What you agree to by signing', agree)}`, false);
}

/**
 * The whole result section. `report` is what the function gathered:
 * { input, error } or { url, host, checkedAt, fetchError } or { url, host, checkedAt, status, redirect, request, dns[] }.
 */
// With example: true the result is the made-up one the built page shows before anyone has checked anything.
export function renderResult(report, { example = false } = {}) {
  const open = (title) => `<section class="seller-check-result${example ? ' seller-check-example' : ''}" aria-labelledby="seller-check-result">\n<h2 id="seller-check-result">${esc(example ? 'What a result looks like' : title)}</h2>`;
  const foot = '</section>';
  if (report.error) return `${open('Not checked')}\n<p>${esc(REASON_TEXT[report.error] ?? REASON_TEXT.not_a_url)}</p>\n${foot}`;

  if (report.fetchError) {
    const why = { timeout: `It didn't answer within ${LIMITS.timeoutMs / 1000} seconds.`, unreachable: "This page couldn't reach it.", too_large: 'Its answer was larger than this page reads.' }[report.fetchError] ?? "This page couldn't read it.";
    return `${open('No answer to read')}\n${sheet(report, `<h3 class="terms-summary">No answer to read.</h3>\n<p class="terms-text">${esc(why)} The address was ${code(report.url)}.</p>`)}\n${foot}`;
  }
  const req = report.request;
  if (!req.found) {
    const moved = report.redirect ? ` It answered with a redirect to ${code(report.redirect)}, which this page doesn't follow. Paste that address to check it.` : '';
    const unreadable = req.problems.includes('header_unreadable') ? ' It sent a PAYMENT-REQUIRED header that this page could not decode.' : '';
    return `${open('No payment request found')}\n${sheet(report, `<h3 class="terms-summary">No x402 payment request at this address.</h3>\n<p class="terms-text">${code(report.url)} answered with status ${esc(String(report.status))}, and neither its headers nor its body carried one.${moved}${unreadable}</p>\n<p class="terms-text">A paid API answers an unpaid GET request with status 402 and its terms. This one may not be an x402 API, may need another method or other parameters, or may charge only on some paths.</p>`)}\n${foot}`;
  }
  const where = req.source === 'header' ? 'in the PAYMENT-REQUIRED header' : 'in the response body';
  const version = req.version ? `x402 version ${esc(String(req.version))}` : 'no x402 version given';
  const status = report.status === 402 ? 'status 402' : `status ${esc(String(report.status))}, where 402 is the usual one`;
  const parts = [open('What the seller asks for')];
  // Said once, before the terms: what was read and when, and that nothing was paid.
  parts.push(
    example
      ? `<p class="terms-lead">An example with a made-up seller, ${code(report.url)}. Paste a real address above to read a real one.</p>`
      : `<p class="terms-lead">Read ${code(report.url)} with one GET request, ${esc(report.checkedAt)}. Nothing was paid and nothing was signed.</p>`,
  );
  if (!req.accepts.length) parts.push(sheet(report, '<h3 class="terms-summary">It asks for payment, and lists no way to pay.</h3>', false));
  req.accepts.forEach((offer, i) => parts.push(offerHtml(report, describeOffer(offer, report.now), report.dns?.[i] ?? null, i, req.accepts.length)));
  const description = req.resource && typeof req.resource.description === 'string' ? req.resource.description : req.accepts.find((a) => typeof a.description === 'string')?.description;
  const notes = [`The payment request came ${where} (${version}, ${status})${req.total > req.accepts.length ? `, and lists ${req.total} ways to pay, of which this page shows the first ${req.accepts.length}` : ''}.`];
  if (description) notes.push(`The seller describes it as: ${esc(clean(description))}`);
  notes.push("These are the seller's own words and numbers, and DNS answers at the moment of the check. This page doesn't say whether a seller is honest or whether a price is fair.");
  parts.push(`<div class="terms-foot">\n${notes.map((n) => `<p>${n}</p>`).join('\n')}\n</div>`);
  parts.push(foot);
  return parts.join('\n');
}
