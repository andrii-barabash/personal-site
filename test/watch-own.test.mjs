// Tests for "My own trackers and tests" on the watch page: built from the
// site's own trackers and attack catalog. No network. Run with `npm test`.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { watchData } from '../templates/watch-files.mjs';
import { ownView, watchPage, watchView } from '../templates/watch.mjs';

const NOW = '2026-12-27T09:00:00Z';
const SITE = { name: 'Example Person', url: 'https://example.com', disclosure: 'Views are my own.', pages: { watch: { description: 'What changed.' } } };
const PAGE = { url: (to) => `..${to}` };
const TRACKERS = [
  { slug: 'alpha', title: 'Alpha tracker: who checks what', path: '/trackers/alpha/', last_checked: '2026-12-13' },
  { slug: 'beta', title: 'Beta tracker: who pays', path: '/trackers/beta/', last_checked: '2026-12-27' },
];
const ROWS = new Map([['alpha', ['One', 'Two', 'Three']], ['beta', ['Only']]]);
const CATALOG = {
  attacks: [
    { id: 'old-one', title: 'An old attack', published: '2026-11-23', html: { before: 'x', after: 'y' } },
    { id: 'new-one', title: 'A new attack', published: '2026-12-27', html: { result: 'x', open: 'y' } },
  ],
};
const source = { kind: 'github', key: 'github:example/proto@main:specs/spec.md', owner: 'example', repo: 'proto', ref: 'main', path: 'specs/spec.md', label: 'Example spec', cited_by: [{ tracker: 'alpha', rows: [], read: '2026-12-13', read_from: 'note' }] };
const view = (generated = NOW) => {
  const v = watchView({ sources: [source], outOfReach: 0, cited: 1 }, { generated, sources: [{ key: source.key, kind: 'github', commit: 'a'.repeat(40), changed: '2026-12-18', title: 't', ok: true, last_read: NOW }] }, TRACKERS, { today: '2026-12-27' });
  v.own = ownView(v, TRACKERS, ROWS, CATALOG);
  return v;
};

test('ownView: each tracker with its rows, last check and sources read here; the catalog with its newest entry', () => {
  const own = view().own;
  // Newest check first.
  assert.deepEqual(own.trackers, [
    { slug: 'beta', title: 'Beta tracker', path: '/trackers/beta/', rows: 1, lastChecked: '2026-12-27', readHere: 0, changedSince: 0 },
    { slug: 'alpha', title: 'Alpha tracker', path: '/trackers/alpha/', rows: 3, lastChecked: '2026-12-13', readHere: 1, changedSince: 1 },
  ]);
  assert.deepEqual(own.attacks, { count: 2, fixed: 1, open: 1, newest: { id: 'new-one', title: 'A new attack', published: '2026-12-27' } });
  assert.deepEqual(ownView({ sinceRead: [] }, [], new Map(), { attacks: [] }).attacks, { count: 0, fixed: 0, open: 0, newest: null });
});

test('page and data file: the section says what the site says, and counts days from the day of the build', () => {
  const v = view();
  const html = watchPage(SITE, PAGE, { view: v });
  assert.match(html, /<h2 id="my-own-work">My own trackers and tests<\/h2>/);
  assert.match(html, /<li class="watch-own"><a href="\.\.\/trackers\/beta\/">Beta tracker<\/a>\n<span class="label">1 row · last checked <time datetime="2026-12-27">Dec 27, 2026<\/time>, the day this page was built · none of its sources is read here<\/span><\/li>/);
  assert.match(html, /Alpha tracker<\/a>\n<span class="label">3 rows · last checked <time datetime="2026-12-13">[^<]+<\/time>, 14 days before this page was built · 1 of its sources read here every day, <a href="#changed-since-read">1 changed since<\/a>/);
  assert.match(html, /has 2 published attacks on my own payout prototype.*1 of them describe what happened before and after a fix, and 1 say what is still open\. The newest is <a href="\.\.\/attacks\/#new-one">A new attack<\/a>/);
  const own = watchData(SITE, v).my_own_work;
  assert.equal(own.as_of, '2026-12-27');
  assert.deepEqual(own.trackers[1], { tracker: 'Alpha tracker', url: 'https://example.com/trackers/alpha/', rows: 3, last_checked: '2026-12-13', sources_read_here_every_day: 1, of_those_changed_since_read: 1 });
  assert.equal(own.attack_catalog.newest.url, 'https://example.com/attacks/#new-one');
  // Without data, and without the section's view, the page says nothing about it.
  assert.ok(!watchPage(SITE, PAGE, { view: { ...view(null), own: v.own } }).includes('my-own-work'));
  const bare = view();
  delete bare.own;
  assert.ok(!watchPage(SITE, PAGE, { view: bare }).includes('my-own-work'));
  assert.equal(watchData(SITE, bare).my_own_work, null);
});
