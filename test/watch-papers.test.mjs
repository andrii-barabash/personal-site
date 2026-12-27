// Tests for the papers on the watch page: the arXiv papers the trackers cite,
// each one's current version and its day. No network. Run with `npm test`.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { classifyPaper, collect, collectWatchSources, paperLinks, parsePapers, summarize } from '../scripts/watch.mjs';
import { watchData, watchFeed } from '../templates/watch-files.mjs';
import { paperTitle, sinceReadLine, watchPage, watchView } from '../templates/watch.mjs';

const NOW = '2026-12-27T09:00:00Z';
const SITE = { name: 'Example Person', url: 'https://example.com', disclosure: 'Views are my own.', pages: { watch: { description: 'What changed.' } } };
const PAGE = { url: (to) => `..${to}` };
const TRACKERS = [{ slug: 'alpha', title: 'Alpha tracker: who checks what', path: '/trackers/alpha/' }];

/** One entry as arXiv's API writes it, with the parts this code doesn't read left in. */
const entry = (id, version, updated, published, title = 'A Paper\n  About Payments') => `  <entry>
    <id>http://arxiv.org/abs/${id}v${version}</id>
    <updated>${updated}T17:59:59Z</updated>
    <published>${published}T08:00:01Z</published>
    <title>${title}</title>
    <summary>  An abstract. </summary>
    <author><name>A. Author</name></author>
    <link href="http://arxiv.org/abs/${id}v${version}" rel="alternate" type="text/html"/>
  </entry>`;
const reply = (...entries) => `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title type="html">ArXiv Query</title>
  <id>http://arxiv.org/api/abc</id>
  <updated>2026-12-27T00:00:00-05:00</updated>
${entries.join('\n')}
</feed>`;

const paper = (cited_by, cited_versions = [1]) => ({ kind: 'arxiv', key: 'arxiv:2605.11781', id: '2605.11781', label: '"Five Ways to Pay Twice", preprint, arXiv 2605.11781 v1 (May 12, 2026)', cited_versions, cited_by });
const viewOf = (cited_by, data, cited_versions) => watchView({ sources: [], papers: [paper(cited_by, cited_versions)], outOfReach: 0, cited: 1 }, data, TRACKERS, { today: '2026-12-27' });
const READ = [{ tracker: 'alpha', rows: ['D1. Replay'], read: '2026-12-25', read_from: 'note' }];
const dataWith = (fields) => ({ generated: NOW, sources: [], papers: [{ key: 'arxiv:2605.11781', kind: 'arxiv', id: '2605.11781', ok: true, last_read: NOW, ...fields }] });

test('classifyPaper: a link to a paper on arXiv, with or without a version', () => {
  assert.deepEqual(classifyPaper('https://arxiv.org/abs/2605.11781'), { kind: 'arxiv', key: 'arxiv:2605.11781', id: '2605.11781', citedVersion: null });
  assert.equal(classifyPaper('https://arxiv.org/abs/2605.11781v3').citedVersion, 3);
  assert.equal(classifyPaper('https://arxiv.org/pdf/2605.11781v2.pdf').key, 'arxiv:2605.11781');
  assert.equal(classifyPaper('https://www.arxiv.org/html/2605.11781v2').citedVersion, 2);
  // Not a paper: a listing, a search, another host, plain http, an old-style number.
  for (const url of ['https://arxiv.org/list/cs.CR/recent', 'https://arxiv.org/a/someone', 'https://example.com/abs/2605.11781', 'http://arxiv.org/abs/2605.11781', 'https://arxiv.org/abs/cs/0601001', 'https://arxiv.org/abs/2605.11781v0', 'not a link']) {
    assert.equal(classifyPaper(url), null, url);
  }
  assert.deepEqual(paperLinks({ id: '2605.11781', version: 2 }), { document: 'https://arxiv.org/abs/2605.11781', change: 'https://arxiv.org/abs/2605.11781v2' });
});

test('parsePapers: the current version and its two days, and nothing that makes no sense', () => {
  const ids = ['2605.11781', '2610.35835', '2612.00001', '2612.00002', '2612.00003'];
  const found = parsePapers(
    reply(
      entry('2605.11781', 2, '2026-12-26', '2026-05-12'),
      entry('2610.35835', 1, '2026-10-13', '2026-10-13'),
      entry('2612.00001', 1, '2026-12-20', '2026-12-01'), // version 1 can't have two dates
      entry('2612.00002', 2, '2026-11-01', '2026-12-01'), // revised before it was posted
      entry('2699.99999', 3, '2026-12-01', '2026-11-01'), // not asked for
      entry('2605.11781', 9, '2026-12-27', '2026-05-12'), // a second entry for the same paper
    ),
    ids,
  );
  assert.deepEqual([...found.keys()], ['2605.11781', '2610.35835']);
  assert.deepEqual(found.get('2605.11781'), { version: 2, changed: '2026-12-26', first: '2026-05-12' });
  assert.deepEqual(found.get('2610.35835'), { version: 1, changed: '2026-10-13', first: '2026-10-13' });
  // An empty reply, an error page and a day that doesn't exist give nothing.
  assert.equal(parsePapers(reply(), ids).size, 0);
  assert.equal(parsePapers('<html>Rate exceeded.</html>', ids).size, 0);
  assert.equal(parsePapers(reply(entry('2612.00003', 2, '2026-02-30', '2026-01-01')), ids).size, 0);
});

test('collectWatchSources: papers are their own list, with the versions the notes name', () => {
  const dir = mkdtempSync(join(tmpdir(), 'watch-papers-'));
  mkdirSync(join(dir, 'alpha'));
  writeFileSync(
    join(dir, 'alpha', 'index.md'),
    `---\ntitle: Alpha\nlast_checked: 2026-12-20\n---\n\n| Row | What |\n| --- | --- |\n| **D1. Replay** | Seen[^p1][^p2] |\n\n## Sources\n\n[^p1]: "Five Ways to Pay Twice", preprint, arXiv 2605.11781 v1 (May 12, 2026), read Dec 25, 2026: https://arxiv.org/abs/2605.11781\n[^p2]: A. Author, "Second Paper Here", arXiv 2610.35835, version 4 (Dec 2, 2026), section 3, read Dec 26, 2026: https://arxiv.org/abs/2610.35835v3\n[^web]: Example, developer page, read Dec 25, 2026: https://example.com/docs\n`,
  );
  try {
    const { sources, papers, outOfReach, cited } = collectWatchSources(dir);
    assert.equal(cited, 3);
    assert.equal(outOfReach, 1); // only the developer page
    assert.deepEqual(sources, []);
    assert.deepEqual(papers.map((p) => [p.key, p.cited_versions]), [['arxiv:2605.11781', [1]], ['arxiv:2610.35835', [3, 4]]]);
    assert.equal(papers[0].cited_by[0].read, '2026-12-25');
    assert.ok(!('citedVersion' in papers[0]) && !('cited_revisions' in papers[0]));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('collect: one request for every paper; a failed run keeps the last version read', async () => {
  const papers = [paper(READ), { ...paper(READ), key: 'arxiv:2610.35835', id: '2610.35835', label: 'Second' }];
  const calls = [];
  const http = (body, status = 200) => async (url) => (calls.push(url), { status, headers: {}, body });
  const first = await collect({ sources: [], papers, outOfReach: 0, cited: 2 }, null, http(reply(entry('2605.11781', 1, '2026-05-12', '2026-05-12'))), '2026-12-26T09:00:00Z');
  assert.deepEqual(calls, ['https://export.arxiv.org/api/query?id_list=2605.11781,2610.35835&max_results=2']);
  assert.deepEqual(first.papers.map((p) => [p.key, p.ok, p.version ?? null]), [['arxiv:2605.11781', true, 1], ['arxiv:2610.35835', false, null]]);
  assert.equal(first.papers[1].last_read, null);
  assert.match(first.papers[1].error, /not in the reply/);

  const second = await collect({ sources: [], papers, outOfReach: 0, cited: 2 }, first, http(reply(entry('2605.11781', 2, '2026-12-26', '2026-05-12'), entry('2610.35835', 1, '2026-10-13', '2026-10-13'))), NOW);
  assert.deepEqual(second.papers[0], { key: 'arxiv:2605.11781', kind: 'arxiv', label: papers[0].label, id: '2605.11781', cited_versions: [1], version: 2, changed: '2026-12-26', first: '2026-05-12', ok: true, last_read: NOW, cited_by: READ });
  const summary = summarize(first, second);
  assert.match(summary, /now version 2 of 2026-12-26 \(was version 1 of 2026-05-12\)/);
  assert.match(summary, /arXiv:2610\.35835\): read for the first time: version 1 of 2026-10-13/);

  // arXiv is down: every paper keeps what was read, and says when.
  const third = await collect({ sources: [], papers, outOfReach: 0, cited: 2 }, second, http('Service Unavailable', 503), '2026-12-28T09:00:00Z');
  assert.deepEqual(third.papers.map((p) => [p.ok, p.version, p.last_read, p.error]), [[false, 2, NOW, 'HTTP 503'], [false, 1, NOW, 'HTTP 503']]);
  // No papers cited: no request and no list.
  calls.length = 0;
  const none = await collect({ sources: [], papers: [], outOfReach: 0, cited: 0 }, null, http(''), NOW);
  assert.ok(!('papers' in none) && calls.length === 0);
});

test('page: the paper, its version and days; a version dated after the tracker read it is flagged', () => {
  const view = viewOf(READ, dataWith({ version: 2, changed: '2026-12-26', first: '2026-05-12' }));
  assert.equal(view.papers[0].label, 'Five Ways to Pay Twice');
  assert.equal(view.papers[0].citedBy[0].changedSince, true);
  assert.deepEqual(view.sinceRead.map((t) => [t.slug, t.read, t.changed.length]), [['alpha', 1, 1]]);
  const html = watchPage(SITE, PAGE, { view });
  assert.match(html, /<h2 id="research">Research the trackers cite<\/h2>\n<p>1 paper on arXiv that my trackers cite/);
  assert.match(html, /<li class="watch-paper"><a href="https:\/\/arxiv\.org\/abs\/2605\.11781">Five Ways to Pay Twice<\/a>\n<span class="label">arXiv:2605\.11781 · <a href="https:\/\/arxiv\.org\/abs\/2605\.11781v2">version 2<\/a>, dated <time datetime="2026-12-26">Dec 26, 2026<\/time> · first posted <time datetime="2026-05-12">/);
  assert.match(html, /A tracker note still names version 1\./);
  assert.match(html, /<li class="since-read-entry"><a href="https:\/\/arxiv\.org\/abs\/2605\.11781">[^<]+<\/a>\n<span class="label">Last changed <time datetime="2026-12-26">[^<]+<\/time> · <a href="https:\/\/arxiv\.org\/abs\/2605\.11781v2">version 2<\/a>/);
  assert.match(sinceReadLine(view, 'alpha', PAGE.url), /1 of this page's sources is a file, draft or paper that code reads every day\. .*1 has changed since it was read/);

  // The same version, read by the tracker on the day it is dated or later: not flagged, and no note about an older version.
  const same = viewOf([{ ...READ[0], read: '2026-12-26' }], dataWith({ version: 2, changed: '2026-12-26', first: '2026-05-12' }), [2]);
  assert.equal(same.papers[0].citedBy[0].changedSince, false);
  assert.ok(!watchPage(SITE, PAGE, { view: same }).includes('still names version'));
  // Version 1: one date, and no "first posted".
  const one = watchPage(SITE, PAGE, { view: viewOf(READ, dataWith({ version: 1, changed: '2026-05-12', first: '2026-05-12' })) });
  assert.ok(!one.includes('first posted <time') && one.includes('None has been revised since it was first posted.'));
});

test('page: a paper that was never read shows no version, and one with a broken entry is not trusted', () => {
  for (const data of [{ generated: NOW, sources: [] }, dataWith({ version: 0, changed: '2026-12-26', first: '2026-05-12' }), dataWith({ version: 2, changed: '2026-05-01', first: '2026-05-12' }), dataWith({ version: '2', changed: '2026-12-26', first: '2026-05-12' })]) {
    const view = viewOf(READ, data);
    assert.equal(view.papers.length, 0);
    assert.equal(view.papersUnread.length, 1);
    const html = watchPage(SITE, PAGE, { view });
    assert.match(html, /<li class="watch-paper-unread"><a href="https:\/\/arxiv\.org\/abs\/2605\.11781">/);
    assert.ok(!html.includes('class="watch-paper"'));
    assert.equal(sinceReadLine(view, 'alpha', PAGE.url), '');
  }
  // A run that failed keeps the last version and says so.
  const kept = watchPage(SITE, PAGE, { view: viewOf(READ, { generated: NOW, sources: [], papers: [{ key: 'arxiv:2605.11781', version: 1, changed: '2026-05-12', first: '2026-05-12', ok: false, last_read: '2026-12-26T09:00:00Z', error: 'HTTP 503' }] }) });
  assert.match(kept, /Could not be read today\.<\/strong> This is the version on <time datetime="2026-12-26">/);
  // No papers cited: no section.
  assert.ok(!watchPage(SITE, PAGE, { view: watchView({ sources: [], outOfReach: 0, cited: 0 }, { generated: NOW, sources: [] }, TRACKERS, { today: '2026-12-27' }) }).includes('id="research"'));
});

test('files: the data file and the feed carry each paper, and the feed id changes with the version', () => {
  const view = viewOf(READ, dataWith({ version: 2, changed: '2026-12-26', first: '2026-05-12' }));
  const json = watchData(SITE, view);
  assert.deepEqual(json.papers, [
    {
      title_as_the_tracker_gives_it: 'Five Ways to Pay Twice',
      arxiv_id: '2605.11781',
      url: 'https://arxiv.org/abs/2605.11781',
      version: 2,
      version_dated: '2026-12-26',
      first_posted: '2026-05-12',
      version_url: 'https://arxiv.org/abs/2605.11781v2',
      versions_named_by_tracker_notes: [1],
      read_in_last_run: true,
      last_read: NOW,
      cited_by: [{ tracker: 'Alpha tracker', url: 'https://example.com/trackers/alpha/', rows: ['D1. Replay'], read: '2026-12-25', read_day_from: "the tracker's note", changed_since_read: true }],
    },
  ]);
  assert.equal(json.changed_since_a_tracker_read_it.items.length, 1);
  const feed = watchFeed(SITE, view);
  assert.match(feed, /<id>https:\/\/example\.com\/watch\/#arxiv%3A2605\.11781@v2<\/id>/);
  assert.match(feed, /<category term="Paper on arXiv"\/>/);
  assert.match(feed, /due a second reading/);
  assert.equal(paperTitle('C. Chen and 5 other authors, "Broken Promises: Agent Abuse", arXiv 2612.34920'), 'Broken Promises: Agent Abuse');
  assert.equal(paperTitle('A note with no title in quotation marks'), 'A note with no title in quotation marks');
});
