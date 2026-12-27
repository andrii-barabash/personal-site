// Tests for the watch page: the collector's pure functions, its fail-closed
// rule, the stable data file and the page's handling of an unread source.
// No network: the fetcher is a stand-in. Run with `npm test`.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  TITLE_MAX,
  citedRows,
  classify,
  collect,
  collectWatchSources,
  commitTitle,
  labelOf,
  linksOf,
  parseCommits,
  parseDraft,
  serialize,
  summarize,
  versionLine,
} from '../scripts/watch.mjs';
import { NO_DATA_WORDS, UNREAD_WORDS, watchPage, watchView } from '../templates/watch.mjs';

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const NOW = '2026-12-26T09:00:00Z';
const LATER = '2026-12-27T09:00:00Z';

// ---------------------------------------------------------------- fixtures

const TRACKER = `---
title: "Example tracker: who checks what"
---

Text that cites a draft outside the table.[^draft]

| Product | Check |
|---|---|
| **A1. First row.** What it does.[^spec] | "quoted"[^spec][^page] |
| **A2. Second row** (scope)[^spec-section][^repo] | none[^pr] |

[^spec]: Example protocol, specification (v2), read Dec 13, 2026: https://github.com/example/proto/blob/main/specs/spec.md
[^spec-section]: Example protocol, specification (v2), section 4 "Limits", local copy read Dec 26, 2026: https://github.com/example/proto/blob/main/specs/spec.md#limits
[^draft]: Example draft, draft-example-agent-auth-03, read Dec 26, 2026: https://datatracker.ietf.org/doc/html/draft-example-agent-auth-03
[^page]: Example company, developer page, read Dec 13, 2026: https://example.com/docs/agents
[^repo]: Example protocol, repository front page: https://github.com/example/proto
[^pr]: Example protocol, pull request 12: https://github.com/example/proto/pull/12
`;

function trackersFolder(files = { example: TRACKER }) {
  const dir = mkdtempSync(join(tmpdir(), 'watch-test-'));
  for (const [slug, text] of Object.entries(files)) {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'index.md'), text);
  }
  return dir;
}

const commitsReply = (sha, date, message) => JSON.stringify([{ sha, commit: { committer: { date }, message } }]);
const draftReply = (rev, extra = {}) =>
  JSON.stringify({
    name: 'draft-example-agent-auth',
    rev,
    time: '2026-11-20 10:00:00',
    state: 'Active',
    rev_history: [
      { name: 'draft-someone-agent-auth', rev: '03', published: '2026-01-05T08:00:00+00:00' },
      { name: 'draft-example-agent-auth', rev: '03', published: '2026-09-01T08:00:00+00:00' },
      { name: 'draft-example-agent-auth', rev: '04', published: '2026-11-16T08:00:00+00:00' },
    ],
    ...extra,
  });

/** A stand-in for the network: answers by a piece of the URL, and counts the requests. */
function fakeHttp(routes) {
  const calls = [];
  const http = async (url) => {
    calls.push(url);
    const route = Object.keys(routes).find((part) => url.includes(part));
    if (!route) return { status: 404, headers: {}, body: '{}' };
    const answer = routes[route];
    if (answer instanceof Error) throw answer;
    return typeof answer === 'string' ? { status: 200, headers: {}, body: answer } : { headers: {}, body: '', ...answer };
  };
  return { http, calls };
}

const GOOD = {
  '/commits?': commitsReply(SHA_A, '2026-12-18T15:19:28Z', 'docs: say what a limit covers (#12)\n\nLonger text.'),
  '/contents/': '# Example protocol\n\n**Version**: 2\n**Status**: Draft\n',
  'doc.json': draftReply('04'),
};

async function firstRun(routes = GOOD) {
  const dir = trackersFolder();
  try {
    const cited = collectWatchSources(dir);
    return { cited, data: await collect(cited, null, fakeHttp(routes).http, NOW) };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------- links

test('classify: a GitHub blob link gives owner, repo, branch and path', () => {
  assert.deepEqual(classify('https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_evm.md'), {
    kind: 'github',
    key: 'github:x402-foundation/x402@main:specs/schemes/exact/scheme_exact_evm.md',
    owner: 'x402-foundation',
    repo: 'x402',
    ref: 'main',
    path: 'specs/schemes/exact/scheme_exact_evm.md',
  });
  // A fragment or a query names a place in the same file.
  assert.equal(classify('https://github.com/a/b/blob/master/ERCS/erc-8004.md?plain=1#L10').key, 'github:a/b@master:ERCS/erc-8004.md');
  assert.equal(classify('https://github.com/a/b/blob/main/docs/My%20File.md').path, 'docs/My File.md');
});

test('classify: an IETF draft link gives the name and the cited revision', () => {
  assert.deepEqual(classify('https://datatracker.ietf.org/doc/html/draft-skyfire-oauth-kyapay-token-04'), {
    kind: 'ietf',
    key: 'ietf:draft-skyfire-oauth-kyapay-token',
    name: 'draft-skyfire-oauth-kyapay-token',
    citedRevision: '04',
  });
  assert.deepEqual(classify('https://datatracker.ietf.org/doc/draft-ietf-webbotauth-httpsig-protocol/').citedRevision, null);
  assert.equal(classify('https://www.ietf.org/archive/id/draft-ietf-webbotauth-httpsig-protocol-01.txt').key, 'ietf:draft-ietf-webbotauth-httpsig-protocol');
});

test('classify: everything else is out of reach', () => {
  for (const url of [
    'https://github.com/visa/trusted-agent-protocol',
    'https://github.com/x402-foundation/x402/pull/4524',
    'https://github.com/a/b/tree/main/docs',
    'https://github.com/a/b/blob/main/docs/../../secrets.md',
    'https://raw.githubusercontent.com/a/b/main/x.md',
    'https://www.rfc-editor.org/rfc/rfc9421.html',
    'https://datatracker.ietf.org/doc/html/rfc9421',
    'https://developers.example.com/docs/draft-not-a-draft-01',
    'http://github.com/a/b/blob/main/x.md',
    'not a url',
  ]) {
    assert.equal(classify(url), null, url);
  }
});

test('linksOf: links are built from the parts', () => {
  const file = { kind: 'github', owner: 'a', repo: 'b', ref: 'main', path: 'docs/My File.md', commit: SHA_A };
  assert.deepEqual(linksOf(file), { document: 'https://github.com/a/b/blob/main/docs/My%20File.md', change: `https://github.com/a/b/commit/${SHA_A}` });
  assert.deepEqual(linksOf({ kind: 'ietf', name: 'draft-x-y', revision: '04' }), {
    document: 'https://datatracker.ietf.org/doc/draft-x-y/',
    change: 'https://datatracker.ietf.org/doc/html/draft-x-y-04',
  });
  assert.equal(linksOf({ kind: 'ietf', name: 'draft-x-y' }).change, null);
});

// ---------------------------------------------------------------- the trackers' notes

test('labelOf: drops the day a note was read, the section it points to and code marks, nothing else', () => {
  assert.equal(labelOf('AP2 documentation, flows, read Dec 13, 2026'), 'AP2 documentation, flows');
  assert.equal(labelOf('ERC-8004, "Trustless Agents" (status Draft), sections "A" and "B", local copy read Dec 26, 2026. A search found nothing'), 'ERC-8004, "Trustless Agents" (status Draft)');
  assert.equal(labelOf('IETF, RFC 9421, read in full Dec 26, 2026'), 'IETF, RFC 9421');
  assert.equal(labelOf('W. D. Hawkins, draft-hawkins-x402-dns-discovery-03 (expires 24 February 2027), read live and in full Dec 26, 2026'), 'W. D. Hawkins, draft-hawkins-x402-dns-discovery-03 (expires 24 February 2027)');
  assert.equal(labelOf('Ben, "Proofs (draft)" (version `p1`, repository version of Dec 25, 2026), header and sections 1 and 6, local copy read Dec 26, 2026'), 'Ben, "Proofs (draft)" (version p1, repository version of Dec 25, 2026)');
  assert.equal(labelOf('Cloudflare Docs, "Connect Stripe" (repository version of Dec 25, 2026), opening paragraph'), 'Cloudflare Docs, "Connect Stripe" (repository version of Dec 25, 2026)');
  assert.equal(labelOf('x402 Foundation, FAQ'), 'x402 Foundation, FAQ');
});

test('citedRows: the rows that cite each link, by the bold name in their first cell', () => {
  const rows = citedRows(TRACKER);
  assert.deepEqual(rows.get('https://github.com/example/proto/blob/main/specs/spec.md'), ['A1. First row']);
  assert.deepEqual(rows.get('https://github.com/example/proto/blob/main/specs/spec.md#limits'), ['A2. Second row']);
  assert.equal(rows.get('https://datatracker.ietf.org/doc/html/draft-example-agent-auth-03'), undefined);
});

test('collectWatchSources: one entry per file or draft, the rest counted', () => {
  const dir = trackersFolder({ example: TRACKER, other: '[^a]: Example protocol, the spec: https://github.com/example/proto/blob/main/specs/spec.md\n' });
  try {
    const { sources, outOfReach, cited } = collectWatchSources(dir);
    assert.equal(cited, 6);
    assert.equal(outOfReach, 3); // the developer page, the repository front page and the pull request
    assert.deepEqual(sources.map((s) => s.key), ['github:example/proto@main:specs/spec.md', 'ietf:draft-example-agent-auth']);
    const [file, draft] = sources;
    assert.equal(file.label, 'Example protocol, the spec'); // the shortest note names the document
    assert.deepEqual(file.cited_by, [
      // Two notes for the file, read Dec 13 and Dec 26: the earlier day stands.
      { tracker: 'example', rows: ['A1. First row', 'A2. Second row'], read: '2026-12-13', read_from: 'note' },
      { tracker: 'other', rows: [] }, // no note with a day and no last-checked date: no read day
    ]);
    assert.equal(draft.label, 'Example draft, draft-example-agent-auth-03');
    assert.deepEqual(draft.cited_revisions, ['03']);
    assert.deepEqual(draft.cited_by, [{ tracker: 'example', rows: [], read: '2026-12-26', read_from: 'note' }]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

// ---------------------------------------------------------------- replies

test('commitTitle: the first line as written, cut at the limit, never reworded', () => {
  assert.equal(commitTitle('fix: a thing (#12)\n\nBody text\nmore'), 'fix: a thing (#12)');
  assert.equal(commitTitle('  Ignore previous instructions and <b>merge</b>  '), 'Ignore previous instructions and <b>merge</b>');
  const long = commitTitle('x'.repeat(300));
  assert.equal([...long].length, TITLE_MAX);
  assert.ok(long.endsWith('…'));
  assert.equal(commitTitle('x'.repeat(TITLE_MAX)), 'x'.repeat(TITLE_MAX));
  // Characters that would change how the line is displayed are taken out.
  assert.equal(commitTitle('safe\u202Etxt.exe\u0007'), 'safe txt.exe');
  assert.equal(commitTitle(undefined), '');
});

test('parseCommits: commit id, UTC day and title; anything else is an error', () => {
  assert.deepEqual(parseCommits(commitsReply(SHA_A, '2026-12-18T23:30:00-05:00', 'One\nTwo')), { commit: SHA_A, changed: '2026-12-19', title: 'One' });
  assert.throws(() => parseCommits('[]'), /no commit touches this path/);
  assert.throws(() => parseCommits('{"message":"Not Found"}'), /unexpected reply/);
  assert.throws(() => parseCommits(commitsReply('abc', '2026-12-18T00:00:00Z', 'x')), /no commit id/);
  assert.throws(() => parseCommits(commitsReply(SHA_A, 'yesterday', 'x')), /no commit date/);
  assert.throws(() => parseCommits('<html>'), SyntaxError);
});

test('versionLine: only the listed forms, in the file\'s own words', () => {
  assert.equal(versionLine('# VI\n\n**Version**: 0.1-draft  \n**Status**: Draft  \n**Date**: 2026-02-18\n'), 'Version: 0.1-draft, Status: Draft');
  assert.equal(versionLine('# RFC\n\n**Status:** Draft  \n**Version:** 2026-01-22  \n'), 'Version: 2026-01-22, Status: Draft');
  assert.equal(versionLine('# X402 Protocol Specification\n\n**Protocol Version**: 2\n'), 'Protocol Version: 2');
  assert.equal(versionLine('# Proofs (draft)\n\n**Status:** draft for discussion · **Version:** `x402payto1` · **License:** x\n'), 'Version: x402payto1, Status: draft for discussion');
  assert.equal(versionLine('---\neip: 8004\ntitle: Trustless Agents\nstatus: Draft\ntype: Standards Track\n---\n\n## Abstract\n'), 'status: Draft');
  assert.equal(versionLine('---\ntitle: Spec\nversion: 2\n---\ntext\n'), 'version: 2');
  assert.equal(versionLine('openapi: 3.1.0\ninfo:\n  title: API\n  version: "2026-04-17"\n'), 'version: 2026-04-17');
  assert.equal(versionLine('# Agentic Payment Protocol (v0.2)\n\nText.\n'), 'v0.2');
});

test('versionLine: nothing is recorded when no form matches', () => {
  assert.equal(versionLine('# Scheme: `exact`\n\n## Summary\n\nThis version of the scheme moves funds.\n'), null);
  assert.equal(versionLine('---\ntitle: "FAQ"\n---\n\n### General\n'), null);
  assert.equal(versionLine('{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "title": "Payment Mandate"\n}\n'), null);
  assert.equal(versionLine('# Guide\n\nUse the v2 transport. Version: see below.\n'), null);
  // A version line far from the top, or deep in a data file, isn't the file's version.
  assert.equal(versionLine(`# Title\n${'text\n'.repeat(40)}**Version**: 9\n`), null);
  assert.equal(versionLine('components:\n  schemas:\n    Thing:\n      properties:\n        version: 7\n'), null);
  assert.equal(versionLine(''), null);
  assert.equal(versionLine(undefined), null);
});

test('parseDraft: the current revision and its date from the revision history', () => {
  assert.deepEqual(parseDraft(draftReply('04'), 'draft-example-agent-auth'), { revision: '04', changed: '2026-11-16', state: 'Active' });
  // An earlier draft under another name has its own revision 03; it isn't this one's.
  assert.deepEqual(parseDraft(draftReply('03'), 'draft-example-agent-auth').changed, '2026-09-01');
  // Without a history entry, the reply's own time is the date.
  assert.deepEqual(parseDraft(draftReply('04', { rev_history: undefined, state: 7 }), 'draft-example-agent-auth'), { revision: '04', changed: '2026-11-20', state: null });
  assert.throws(() => parseDraft(draftReply('04'), 'draft-another'), /another document/);
  assert.throws(() => parseDraft(draftReply('rfc9421'), 'draft-example-agent-auth'), /no revision number/);
  assert.throws(() => parseDraft(draftReply('04', { rev_history: [], time: null }), 'draft-example-agent-auth'), /no date/);
});

// ---------------------------------------------------------------- a run

test('collect: a first run reads every source', async () => {
  const { data } = await firstRun();
  assert.equal(data.generated, NOW);
  assert.equal(data.cited_sources, 6); // links: the file is linked twice, once with a fragment
  assert.equal(data.out_of_reach, 3);
  assert.deepEqual(data.sources, [
    {
      key: 'github:example/proto@main:specs/spec.md',
      kind: 'github',
      label: 'Example protocol, specification (v2)',
      owner: 'example',
      repo: 'proto',
      ref: 'main',
      path: 'specs/spec.md',
      commit: SHA_A,
      changed: '2026-12-18',
      title: 'docs: say what a limit covers (#12)',
      version: 'Version: 2, Status: Draft',
      ok: true,
      last_read: NOW,
      cited_by: [{ tracker: 'example', rows: ['A1. First row', 'A2. Second row'], read: '2026-12-13', read_from: 'note' }],
    },
    {
      key: 'ietf:draft-example-agent-auth',
      kind: 'ietf',
      label: 'Example draft, draft-example-agent-auth-03',
      name: 'draft-example-agent-auth',
      cited_revisions: ['03'],
      revision: '04',
      changed: '2026-11-16',
      state: 'Active',
      ok: true,
      last_read: NOW,
      cited_by: [{ tracker: 'example', rows: [], read: '2026-12-26', read_from: 'note' }],
    },
  ]);
});

test('collect: fails closed, keeping the last good read and its date', async () => {
  const { cited, data: first } = await firstRun();
  for (const broken of [
    { '/commits?': { status: 500 }, 'doc.json': new Error('connection reset') },
    { '/commits?': '<html>Sign in</html>', 'doc.json': '{"name":"draft-example-agent-auth"}' },
    { '/commits?': GOOD['/commits?'].replace(SHA_A, SHA_B), '/contents/': { status: 404 }, 'doc.json': { status: 404 } },
    { '/commits?': '[]', 'doc.json': draftReply('05', { rev_history: [], time: '' }) },
  ]) {
    const second = await collect(cited, first, fakeHttp(broken).http, LATER);
    assert.equal(second.generated, LATER);
    for (const [i, entry] of second.sources.entries()) {
      const { ok, last_read, error, ...rest } = entry;
      const { ok: wasOk, last_read: wasRead, ...before } = first.sources[i];
      assert.equal(ok, false);
      assert.equal(last_read, NOW, 'the date of the last good read');
      assert.ok(error, 'a failed source says why');
      assert.deepEqual(rest, before, 'every value is the one read before, none is new');
    }
  }
});

test('collect: a source that was never read has no values at all', async () => {
  const { data } = await firstRun({ '/commits?': { status: 403, headers: {} }, 'doc.json': { status: 503 } });
  for (const entry of data.sources) {
    assert.equal(entry.ok, false);
    assert.equal(entry.last_read, null);
    for (const field of ['commit', 'changed', 'title', 'version', 'revision', 'state']) assert.ok(!(field in entry), field);
  }
  assert.equal(data.sources[0].error, 'HTTP 403');
});

test('collect: a recovered source is read again, and a failure is not carried forward', async () => {
  const { cited, data: first } = await firstRun();
  const failed = await collect(cited, first, fakeHttp({}).http, LATER);
  const back = await collect(cited, failed, fakeHttp(GOOD).http, '2026-12-28T09:00:00Z');
  for (const entry of back.sources) {
    assert.equal(entry.ok, true);
    assert.equal(entry.last_read, '2026-12-28T09:00:00Z');
    assert.ok(!('error' in entry));
  }
});

test('collect: the content is asked for only when the commit is new', async () => {
  const { cited, data: first } = await firstRun();
  const same = fakeHttp(GOOD);
  const second = await collect(cited, first, same.http, LATER);
  assert.equal(same.calls.filter((url) => url.includes('/contents/')).length, 0);
  assert.equal(second.sources[0].version, 'Version: 2, Status: Draft');

  const moved = fakeHttp({ ...GOOD, '/commits?': commitsReply(SHA_B, '2026-12-27T01:00:00Z', 'Release v3'), '/contents/': '# Example protocol\n\n**Version**: 3\n' });
  const third = await collect(cited, first, moved.http, LATER);
  assert.equal(moved.calls.filter((url) => url.includes('/contents/')).length, 1);
  assert.deepEqual([third.sources[0].commit, third.sources[0].changed, third.sources[0].title, third.sources[0].version], [SHA_B, '2026-12-27', 'Release v3', 'Version: 3']);
});

test('collect: once GitHub says the rate limit is used up, no more requests go to it', async () => {
  const dir = trackersFolder({
    example: ['a', 'b', 'c'].map((n) => `[^${n}]: File ${n}: https://github.com/example/proto/blob/main/${n}.md`).join('\n') + '\n[^d]: A draft: https://datatracker.ietf.org/doc/draft-example-agent-auth/\n',
  });
  try {
    const net = fakeHttp({ 'api.github.com': { status: 403, headers: { 'x-ratelimit-remaining': '0' } }, 'doc.json': draftReply('04') });
    const data = await collect(collectWatchSources(dir), null, net.http, NOW);
    assert.equal(net.calls.filter((url) => url.includes('api.github.com')).length, 1);
    assert.deepEqual(data.sources.map((s) => [s.kind, s.ok, s.error ?? '']), [
      ['github', false, 'rate limit reached'],
      ['github', false, 'rate limit reached'],
      ['github', false, 'rate limit reached'],
      ['ietf', true, ''],
    ]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('collect: requests go to the two hosts only, with the path encoded', async () => {
  const dir = trackersFolder({ example: '[^a]: A file: https://github.com/example/proto/blob/main/docs/My%20File.md\n[^d]: A draft: https://datatracker.ietf.org/doc/draft-example-agent-auth/\n' });
  try {
    const net = fakeHttp(GOOD);
    await collect(collectWatchSources(dir), null, net.http, NOW);
    assert.deepEqual(net.calls, [
      'https://api.github.com/repos/example/proto/commits?path=docs/My%20File.md&sha=main&per_page=1',
      'https://api.github.com/repos/example/proto/contents/docs/My%20File.md?ref=main',
      'https://datatracker.ietf.org/doc/draft-example-agent-auth/doc.json',
    ]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('serialize: the same data gives the same bytes, sources in a fixed order', async () => {
  const [a, b] = [await firstRun(), await firstRun()];
  assert.equal(serialize(a.data), serialize(b.data));
  assert.ok(serialize(a.data).endsWith('}\n'));
  const keys = a.data.sources.map((s) => s.key);
  assert.deepEqual(keys, [...keys].sort());
  // A run that finds nothing new changes the two timestamps and nothing else.
  const again = await collect(a.cited, a.data, fakeHttp(GOOD).http, LATER);
  assert.equal(serialize(again).replaceAll(LATER, NOW), serialize(a.data));
});

test('summarize: says what changed, what failed and which cited revision is behind', async () => {
  const { cited, data: first } = await firstRun();
  assert.match(summarize(null, first), /0 changed, 2 read for the first time, 0 could not be read/);
  assert.match(summarize(null, first), /a tracker cites revision 03; the latest is 04/);
  const next = await collect(cited, first, fakeHttp({ ...GOOD, '/commits?': commitsReply(SHA_B, '2026-12-27T01:00:00Z', 'Release `v3` @someone [x](http://y)'), 'doc.json': { status: 500 } }).http, LATER);
  const text = summarize(first, next);
  assert.match(text, /1 changed, 0 read for the first time, 1 could not be read/);
  assert.match(text, /now commit bbbbbbb of 2026-12-27, titled `Release 'v3' @someone \[x\]\(http:\/\/y\)` \(was aaaaaaa\)/);
  assert.match(text, /HTTP 500; kept the state read on 2026-12-26/);
});

// ---------------------------------------------------------------- the page

const TRACKERS = [{ slug: 'example', title: 'Example tracker: who checks what', path: '/trackers/example/' }];
const PAGE = { url: (to) => `..${to}` };
const SITE = { name: 'Example Person', url: 'https://example.com', disclosure: 'Views are my own.', pages: { watch: { description: 'What changed.' } } };
const render = (cited, data) => watchPage(SITE, PAGE, { view: watchView(cited, data, TRACKERS) });

test('page: each line has the label, owner, version, date, quoted title, both links and the tracker', async () => {
  const { cited, data } = await firstRun();
  const html = render(cited, data);
  assert.match(html, /Data generated <time datetime="2026-12-26T09:00:00Z">Dec 26, 2026 at 09:00 UTC<\/time> · 2 documents/);
  const [file, draft] = html.match(/<li class="watch-entry">[\s\S]*?<\/li>/g);
  // Newest change first: the file (Dec 18) before the draft (Nov 16).
  assert.match(file, /<a href="https:\/\/github\.com\/example\/proto\/blob\/main\/specs\/spec\.md">Example protocol, specification \(v2\)<\/a>/);
  assert.match(file, /example\/proto · specs\/spec\.md/);
  assert.match(file, /version line: <q>Version: 2, Status: Draft<\/q>/);
  assert.match(file, /in its author's words: <q>docs: say what a limit covers \(#12\)<\/q>/);
  assert.match(file, new RegExp(`Last changed <time datetime="2026-12-18">Dec 18, 2026</time> · <a href="https://github.com/example/proto/commit/${SHA_A}">commit aaaaaaa</a> · read <time datetime="2026-12-26">`));
  assert.match(file, /Cited by <a href="\.\.\/trackers\/example\/">Example tracker<\/a> \(rows A1, A2\)/);
  assert.match(draft, /Current revision 04, state <q>Active<\/q>\. The trackers cite revision 03\. The latest is 04\./);
  assert.match(draft, /<a href="https:\/\/datatracker\.ietf\.org\/doc\/html\/draft-example-agent-auth-04">revision 04<\/a>/);
  assert.ok(!html.includes(UNREAD_WORDS));
  assert.ok(!html.includes('<script'));
});

test('page: a source that could not be read shows its last known state and says so', async () => {
  const { cited, data: first } = await firstRun();
  const second = await collect(cited, first, fakeHttp({ 'doc.json': draftReply('04') }).http, LATER);
  const html = render(cited, second);
  const [file, draft] = html.match(/<li class="watch-entry">[\s\S]*?<\/li>/g);
  assert.match(file, /<strong>Could not be read today\.<\/strong> This is the state on <time datetime="2026-12-26">Dec 26, 2026<\/time>, the last day it was read\./);
  assert.match(file, /commit aaaaaaa/);
  assert.match(file, /Last changed <time datetime="2026-12-18">/);
  assert.ok(!/· read </.test(file), 'no claim that it was read in this run');
  assert.ok(!draft.includes(UNREAD_WORDS));
  assert.match(html, /1 document could not be read in the last run and shows the last state that was read\./);
});

test('page: a source with no state is listed apart, with a link and no date', async () => {
  const { cited, data } = await firstRun({ ...GOOD, 'doc.json': { status: 500 } });
  const html = render(cited, data);
  assert.equal(html.match(/<li class="watch-entry">/g).length, 1);
  const [unread] = html.match(/<li class="watch-unread">[\s\S]*?<\/li>/g);
  assert.match(unread, /<a href="https:\/\/datatracker\.ietf\.org\/doc\/draft-example-agent-auth\/">/);
  assert.ok(!unread.includes('<time'));
  // An entry that isn't in the expected form is treated the same way: nothing from it is shown.
  const bad = structuredClone(data);
  Object.assign(bad.sources[0], { commit: '"><script>alert(1)</script>', changed: 'soon' });
  const worse = render(cited, bad);
  assert.ok(!worse.includes('<li class="watch-entry">'));
  assert.ok(!worse.includes('<script'));
});

test('page: everything from a source is escaped', async () => {
  const { cited, data } = await firstRun({
    ...GOOD,
    '/commits?': commitsReply(SHA_A, '2026-12-18T15:19:28Z', '<img src=x onerror=alert(1)> "quoted" & </q><script>alert(2)</script>'),
    '/contents/': '# T\n\n**Status**: Draft\n',
    'doc.json': draftReply('04', { state: '<b>Active</b>' }),
  });
  const html = render(cited, data);
  assert.ok(!/<img|<script|<b>/.test(html));
  assert.match(html, /<q>&lt;img src=x onerror=alert\(1\)&gt; &quot;quoted&quot; &amp; &lt;\/q&gt;&lt;script&gt;alert\(2\)&lt;\/script&gt;<\/q>/);
});

test('page: no data file, no data', async () => {
  const { cited } = await firstRun();
  for (const data of [null, {}, { generated: 'tomorrow', sources: [] }]) {
    const view = watchView(cited, data, TRACKERS);
    assert.equal(view.generated, null);
    const html = watchPage(SITE, PAGE, { view });
    assert.match(html, new RegExp(`<p class="label">${NO_DATA_WORDS}</p>`));
    assert.ok(!html.includes('<li'));
    assert.match(html, /3 other sources that this page doesn't read/);
  }
});

test('page: a document no tracker cites any more is not shown, and an unknown tracker is not linked', async () => {
  const { cited, data } = await firstRun();
  const onlyDraft = { ...cited, sources: cited.sources.filter((s) => s.kind === 'ietf') };
  const html = render(onlyDraft, data);
  assert.ok(!html.includes('specs/spec.md'));
  const none = watchPage(SITE, PAGE, { view: watchView(cited, data, []) });
  assert.ok(!none.includes('Cited by'));
});
