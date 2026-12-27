// Tests for the watch page's three files (templates/watch-files.mjs): the Atom
// feed, the data as JSON and the documents as CSV, and for the lines that lead
// to them on the page and on the home page. No network. Run with `npm test`.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { home } from '../templates/pages.mjs';
import { watchCsv, watchData, watchFeed, watchJson } from '../templates/watch-files.mjs';
import { WATCH_CSV, WATCH_FEED, WATCH_JSON, watchPage, watchView } from '../templates/watch.mjs';

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const NOW = '2026-12-26T09:00:00Z';
const TODAY = '2026-12-26';
const HOSTILE = '=HYPERLINK("http://x","y") & <script>alert(1)</script>';

const SITE = {
  name: 'Example Person',
  given_name: 'Example',
  family_name: 'Person',
  url: 'https://example.com',
  disclosure: 'Views are my own.',
  positioning: 'p',
  home_intro: 'i',
  contact_line: 'c',
  email: 'a@example.com',
  now: [],
  social: [],
  pages: { watch: { description: 'What changed.' } },
};
const PAGE = { url: (to) => `..${to}` };
const TRACKERS = [{ slug: 'example', title: 'Example tracker: who checks what', path: '/trackers/example/' }];
const FILE = { kind: 'github', key: 'github:example/proto@main:specs/spec.md', owner: 'example', repo: 'proto', ref: 'main', path: 'specs/spec.md', label: 'Example spec', cited_by: [{ tracker: 'example', rows: ['A1. First row', 'A2. Second row'] }] };
const DRAFT = { kind: 'ietf', key: 'ietf:draft-example-agent-auth', name: 'draft-example-agent-auth', label: 'Example draft', cited_revisions: ['04'], cited_by: [{ tracker: 'example', rows: [] }] };
const CITED = { sources: [FILE, DRAFT], outOfReach: 3, cited: 5 };
const PROPOSAL = { key: 'github:example/proto#12', kind: 'pull', owner: 'example', repo: 'proto', number: 12, what: 'It would add a limit per day.', read: '2026-12-20', tracker: 'example', row: 'A2' };

const dataOf = ({ commit = SHA_A, title = HOSTILE, changed = '2026-12-22', ok = true, state = 'open' } = {}) => ({
  generated: NOW,
  sources: [
    { key: FILE.key, kind: 'github', commit, changed, title, version: 'Version: 2', ok, last_read: ok ? NOW : '2026-12-25T09:00:00Z' },
    { key: DRAFT.key, kind: 'ietf', revision: '04', changed: '2026-11-16', state: 'Active', expires: '2027-05-20', ok: true, last_read: NOW },
  ],
  proposals: state ? [{ key: PROPOSAL.key, state, title: 'Add a limit per day', updated: '2026-12-23', ok: true, last_read: NOW }] : [],
});
const viewOf = (data, more = {}) => watchView(CITED, data, TRACKERS, { today: TODAY, proposals: [PROPOSAL], rows: new Map([['example', ['A1. First row', 'A2. Second row']]]), ...more });
const entriesOf = (feed) => [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
const idsOf = (feed) => entriesOf(feed).map((e) => e.match(/<id>([^<]+)<\/id>/)[1]);

test('feed: one entry per document and per proposal with a state, newest first, every link absolute', () => {
  const feed = watchFeed(SITE, viewOf(dataOf()));
  const entries = entriesOf(feed);
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map((e) => e.match(/<updated>([^<]+)</)[1]), ['2026-12-23T00:00:00Z', '2026-12-22T00:00:00Z', '2026-11-16T00:00:00Z']);
  assert.match(feed, /<updated>2026-12-26T09:00:00Z<\/updated>\n<author>/);
  assert.match(feed, /<link rel="self" type="application\/atom\+xml" href="https:\/\/example\.com\/watch\/feed\.xml"\/>/);
  assert.match(entries[1], new RegExp(`<link rel="alternate" type="text/html" href="https://github.com/example/proto/commit/${SHA_A}"/>`));
  assert.match(entries[1], /<title>Example spec: changed Dec 22, 2026<\/title>/);
  assert.match(entries[2], /<title>Example draft: revision 04, Nov 16, 2026<\/title>/);
  assert.match(entries[0], /<title>example\/proto, pull request 12: open, last activity Dec 23, 2026<\/title>/);
  const hrefs = [...feed.replaceAll('&quot;', '"').replaceAll('&amp;', '&').matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length > 8 && hrefs.every((h) => h.startsWith('https://')), hrefs.join(' '));
  assert.match(entries[1], /Cited by .*https:\/\/example\.com\/trackers\/example\/.*\(rows A1, A2\)/);
});

test("feed: an entry's id changes with the commit or the state, and with nothing else", () => {
  const before = idsOf(watchFeed(SITE, viewOf(dataOf())));
  assert.equal(new Set(before).size, 3);
  // The same commit read again a day later, with another title: the same ids.
  const reread = { ...dataOf({ title: 'another title' }), generated: '2026-12-27T09:00:00Z' };
  reread.sources.forEach((s) => (s.last_read = reread.generated));
  reread.proposals.forEach((p) => (p.last_read = reread.generated));
  assert.deepEqual(idsOf(watchFeed(SITE, viewOf(reread, { today: '2026-12-27' }))).sort(), [...before].sort());
  // A new commit: that document's id is new, the others stay.
  const after = idsOf(watchFeed(SITE, viewOf(dataOf({ commit: SHA_B, changed: '2026-12-25' }))));
  assert.equal(after.filter((id) => before.includes(id)).length, 2);
  assert.ok(after.some((id) => id.endsWith(`@${SHA_B}`)));
  // A proposal that is merged: a new entry for it.
  const merged = idsOf(watchFeed(SITE, viewOf(dataOf({ state: 'merged' }))));
  assert.ok(merged.some((id) => id.endsWith('@merged')) && !merged.some((id) => id.endsWith('@open')));
});

test('feed: a hostile commit title stays text, and a proposal with no state has no entry', () => {
  const feed = watchFeed(SITE, viewOf(dataOf()));
  assert.ok(!feed.includes('<script>'));
  // Escaped once for the entry's HTML and once more for the XML around it.
  assert.ok(feed.includes('&amp;lt;script&amp;gt;alert(1)&amp;lt;/script&amp;gt;'));
  assert.equal(entriesOf(watchFeed(SITE, viewOf(dataOf({ state: null })))).length, 2);
});

test('feed: a document that could not be read keeps its entry and says so', () => {
  const feed = watchFeed(SITE, viewOf(dataOf({ ok: false })));
  assert.match(entriesOf(feed).find((e) => e.includes('Example spec')), /could not be read in the last run\. This is the state on Dec 25, 2026/);
});

test('data file: what the page shows, with the citation, the license and what it leaves out', () => {
  const view = viewOf(dataOf());
  const json = JSON.parse(watchJson(SITE, view));
  assert.deepEqual(json, JSON.parse(JSON.stringify(watchData(SITE, view))));
  assert.equal(json.generated, NOW);
  assert.equal(json.how_to_cite, 'Example Person, "Agent payments: what changed", example.com/watch/, data generated Dec 26, 2026.');
  assert.equal(json.license.name, 'CC BY 4.0');
  assert.match(json.license.not_covered, /their authors' own words/);
  assert.deepEqual(json.documents.map((d) => [d.label, d.last_changed]), [['Example spec', '2026-12-22'], ['Example draft', '2026-11-16']]);
  assert.equal(json.documents[0].commit_title_quoted, HOSTILE);
  assert.equal(json.documents[0].cited_by[0].url, 'https://example.com/trackers/example/');
  assert.deepEqual(json.documents[1].revisions_cited_by_trackers, ['04']);
  assert.equal(json.this_week.documents_changed, 1);
  assert.equal(json.this_week.documents_read, 2);
  assert.equal(json.dates.coming[0].kept, 'read by code');
  assert.equal(json.dates.coming[0].date, '2027-05-20');
  assert.equal(json.proposals[0].state, 'open');
  assert.equal(json.sources_this_page_does_not_read, 3);
});

test('CSV: one row per document in the page\'s order, and no quoted cell can start a formula', () => {
  const csv = watchCsv(SITE, viewOf(dataOf()));
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^"Document","Kind","Repository or draft","Path","Last changed"/);
  assert.match(lines[1], /^"Example spec","File in a GitHub repository","example\/proto","specs\/spec\.md","2026-12-22"/);
  assert.ok(lines[1].includes('"\u201C=HYPERLINK(""http://x"",""y"") & <script>alert(1)</script>\u201D"'));
  assert.ok(lines[1].includes('"\u201CVersion: 2\u201D"'));
  assert.match(lines[2], /^"Example draft","IETF Internet-Draft","draft-example-agent-auth","","2026-11-16","revision 04","","","Active","yes"/);
  for (const line of lines) for (const cell of line.slice(1, -1).split('","')) assert.ok(!/^[=+\-@]/.test(cell), cell);
});

test('page: links to the three files, the citation and the license only once there is data', () => {
  const html = watchPage(SITE, PAGE, { view: viewOf(dataOf()) });
  for (const path of [WATCH_FEED, WATCH_JSON, WATCH_CSV]) assert.ok(html.includes(`href="..${path}"`), path);
  assert.match(html, /How to cite this page: Example Person, &quot;Agent payments: what changed&quot;, example\.com\/watch\/, data generated Dec 26, 2026\./);
  assert.match(html, /are under <a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/">CC BY 4\.0<\/a>\. The titles and version lines they quote are their authors&#39; own words and are not covered\./);
  const none = watchPage(SITE, PAGE, { view: viewOf(null) });
  assert.ok(!none.includes('feed.xml') && !none.includes('watch.json') && !none.includes('How to cite'));
});

test('home page: one line with the week\'s first number, no number for old data, no line without data', () => {
  const lineOf = (view) => home(SITE, PAGE, { latest: '', trackers: [], watch: view }).match(/<p class="watch-line">([\s\S]*?)<\/p>/)?.[1];
  assert.match(lineOf(viewOf(dataOf())), /^<a href="\.\.\/watch\/">1 of the 2 specification documents these tables cite changed<\/a> in the 7 days up to <time datetime="2026-12-26">Dec 26, 2026<\/time>\.$/);
  const old = lineOf(viewOf(dataOf(), { today: '2027-01-05' }));
  assert.ok(old.includes('../watch/') && !/\d+ of the/.test(old));
  assert.equal(lineOf(viewOf(null)), undefined);
  assert.equal(lineOf(undefined), undefined);
});
