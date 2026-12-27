// Tests for "changed since a tracker read it": the day a tracker's note says a
// document was read, compared with the day of the document's last change.
// No network. Run with `npm test`.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readDay, readDays } from '../scripts/watch.mjs';
import { watchCsv, watchData, watchFeed } from '../templates/watch-files.mjs';
import { sinceReadLine, watchPage, watchView } from '../templates/watch.mjs';

const NOW = '2026-12-27T09:00:00Z';
const TODAY = '2026-12-27';
const SITE = { name: 'Example Person', url: 'https://example.com', disclosure: 'Views are my own.', pages: { watch: { description: 'What changed.' } } };
const PAGE = { url: (to) => `..${to}` };
const TRACKERS = [
  { slug: 'alpha', title: 'Alpha tracker: who checks what', path: '/trackers/alpha/' },
  { slug: 'beta', title: 'Beta tracker: who pays', path: '/trackers/beta/' },
];
const fileSource = (cited_by) => ({ kind: 'github', key: 'github:example/proto@main:specs/spec.md', owner: 'example', repo: 'proto', ref: 'main', path: 'specs/spec.md', label: 'Example spec', cited_by });
const viewWith = (cited_by, changed, generated = NOW) =>
  watchView({ sources: [fileSource(cited_by)], outOfReach: 0, cited: 1 }, { generated, sources: [{ key: 'github:example/proto@main:specs/spec.md', kind: 'github', commit: 'a'.repeat(40), changed, title: 'docs: reword', ok: true, last_read: generated }], proposals: [] }, TRACKERS, { today: TODAY });

test('readDay: the day a note says its source was read, in every way the trackers write it', () => {
  assert.equal(readDay('Example, spec (v2), read Dec 25, 2026'), '2026-12-25');
  assert.equal(readDay('Example, page (Dec 18, 2026), read live and in full Dec 26, 2026'), '2026-12-26');
  assert.equal(readDay('Example, "Title", read in full Dec 26, 2026. A search found nothing'), '2026-12-26');
  assert.equal(readDay('Example, terms, read December 18, 2026'), '2026-12-18');
  assert.equal(readDay('Example, section 4, local copy read Dec 26, 2026'), '2026-12-26');
  // A date that isn't a reading, a day that doesn't exist, and no date at all.
  assert.equal(readDay('Example, home page, as shown on Dec 26, 2026'), null);
  assert.equal(readDay('Example, post (Jan 8, 2026)'), null);
  assert.equal(readDay('Example, spec, read Feb 30, 2026'), null);
  assert.equal(readDay('Example, FAQ'), null);
});

test('readDays: the note\'s own day, the earliest of several, or the last-checked date', () => {
  const page = `---
title: "T"
last_checked: 2026-12-20
---
[^a]: Spec, read Dec 13, 2026: https://example.com/spec
[^b]: Spec, section 4, read Dec 26, 2026: https://example.com/spec
[^c]: FAQ: https://example.com/faq
[^d]: Terms, read Dec 22, 2026: https://example.com/terms
`;
  const days = readDays(page);
  assert.deepEqual(days.get('https://example.com/spec'), { read: '2026-12-13', from: 'note' });
  assert.deepEqual(days.get('https://example.com/faq'), { read: '2026-12-20', from: 'last_checked' });
  assert.deepEqual(days.get('https://example.com/terms'), { read: '2026-12-22', from: 'note' });
  // No day anywhere: the link has no read day, and nothing is made up for it.
  assert.equal(readDays('[^c]: FAQ: https://example.com/faq\n').has('https://example.com/faq'), false);
});

test('a document counts as changed only when its last change is after the day it was read', () => {
  const cited = [
    { tracker: 'alpha', rows: ['A1. First row'], read: '2026-12-13', read_from: 'note' },
    { tracker: 'beta', rows: [], read: '2026-12-20', read_from: 'last_checked' },
  ];
  const flagged = (changed) => viewWith(cited, changed).sinceRead.map((t) => [t.slug, t.read, t.changed.length]);
  assert.deepEqual(flagged('2026-12-12'), [['alpha', 1, 0], ['beta', 1, 0]]);
  assert.deepEqual(flagged('2026-12-13'), [['alpha', 1, 0], ['beta', 1, 0]]); // the same day isn't counted
  assert.deepEqual(flagged('2026-12-14'), [['alpha', 1, 1], ['beta', 1, 0]]);
  assert.deepEqual(flagged('2026-12-21'), [['alpha', 1, 1], ['beta', 1, 1]]);
  // A tracker with no read day is never flagged: there is nothing to compare with.
  assert.deepEqual(viewWith([{ tracker: 'alpha', rows: [] }], '2026-12-21').sinceRead.map((t) => t.changed.length), [0]);
});

test('page: the section lists each citation that is due a second reading, or says "None."', () => {
  const cited = [
    { tracker: 'alpha', rows: ['A1. First row', 'A2. Second row'], read: '2026-12-13', read_from: 'note' },
    { tracker: 'beta', rows: [], read: '2026-12-10', read_from: 'last_checked' },
  ];
  const html = watchPage(SITE, PAGE, { view: viewWith(cited, '2026-12-18') });
  const section = html.slice(html.indexOf('<h2 id="changed-since-read">'), html.indexOf('<h2', html.indexOf('<h2 id="changed-since-read">') + 10));
  assert.match(section, /2 citations out of 2/);
  assert.equal((section.match(/<li class="since-read-entry">/g) ?? []).length, 2);
  assert.match(section, /<a href="\.\.\/trackers\/alpha\/">Alpha tracker<\/a> \(rows A1, A2\) read it on <time datetime="2026-12-13">Dec 13, 2026<\/time>/);
  assert.match(section, /<a href="\.\.\/trackers\/beta\/">Beta tracker<\/a> was last checked on <time datetime="2026-12-10">/);
  assert.match(section, /Last changed <time datetime="2026-12-18">/);
  assert.match(section, /doesn&#39;t mean a quoted line changed|doesn't mean a quoted line changed/);

  const none = watchPage(SITE, PAGE, { view: viewWith(cited, '2026-12-01') });
  assert.match(none, /<h2 id="changed-since-read">Changed since a tracker read it<\/h2>\n<p>None\. The trackers cite the documents and papers below 2 times/);
  assert.ok(!none.includes('since-read-entry'));
  // Without data the page says nothing about it.
  assert.ok(!watchPage(SITE, PAGE, { view: viewWith(cited, '2026-12-18', null) }).includes('changed-since-read'));
});

test('tracker line: how many of its sources are read daily, and how many changed since', () => {
  const cited = [
    { tracker: 'alpha', rows: [], read: '2026-12-13', read_from: 'note' },
    { tracker: 'beta', rows: [], read: '2026-12-20', read_from: 'note' },
  ];
  const view = viewWith(cited, '2026-12-18');
  assert.match(sinceReadLine(view, 'alpha', PAGE.url), /^<p class="label since-read">1 of this page's sources is a file, draft or paper that code reads every day\. <a href="\.\.\/watch\/#changed-since-read">1 has changed since it was read for this page<\/a>, as of <time datetime="2026-12-27">Dec 27, 2026<\/time>\./);
  assert.match(sinceReadLine(view, 'beta', PAGE.url), /None has changed since it was read for this page/);
  // A tracker none of whose sources is read here, and a site with no data: no line.
  assert.equal(sinceReadLine(view, 'gamma', PAGE.url), '');
  assert.equal(sinceReadLine(viewWith(cited, '2026-12-18', null), 'alpha', PAGE.url), '');
  assert.equal(sinceReadLine(null, 'alpha', PAGE.url), '');
});

test('data file, CSV and feed carry the same flag', () => {
  const cited = [
    { tracker: 'alpha', rows: ['A1. First row'], read: '2026-12-13', read_from: 'note' },
    { tracker: 'beta', rows: [], read: '2026-12-20', read_from: 'note' },
  ];
  const view = viewWith(cited, '2026-12-18');
  const json = watchData(SITE, view);
  assert.equal(json.changed_since_a_tracker_read_it.citations_checked, 2);
  assert.deepEqual(json.changed_since_a_tracker_read_it.items, [{ document: 'Example spec', last_changed: '2026-12-18', tracker: 'Alpha tracker', tracker_url: 'https://example.com/trackers/alpha/', rows: ['A1. First row'], read: '2026-12-13' }]);
  assert.deepEqual(json.documents[0].cited_by.map((c) => [c.tracker, c.read, c.changed_since_read]), [['Alpha tracker', '2026-12-13', true], ['Beta tracker', '2026-12-20', false]]);
  const row = watchCsv(SITE, view).trimEnd().split('\r\n')[1];
  assert.ok(row.includes('"Alpha tracker (read 2026-12-13)"'), row);
  assert.ok(!row.includes('Beta tracker (read'), row);
  const feed = watchFeed(SITE, view);
  assert.ok(feed.includes('This change is dated after'));
  assert.ok(feed.includes('Alpha tracker') && feed.includes('read the document on Dec 13, 2026'));
  assert.ok(!watchFeed(SITE, viewWith(cited, '2026-12-01')).includes('This change is dated after'));
});
