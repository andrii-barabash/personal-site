// Tests for version 2 of the watch page: the week's three counts and their
// windows, the dated items (order, the 90-day timeline, the passed list, two
// sources that disagree), a draft's expiry date, the proposals and the two
// hand-kept lists. No network: the fetcher is a stand-in. Run with `npm test`.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { collect, parseDraft, parseProposal, rowNames, serialize, summarize, TITLE_MAX } from '../scripts/watch.mjs';
import { addDays, checkDates, checkProposals, classifyProposal, daysBetween, isDay, proposalUrl, utcDay } from '../scripts/watch-lists.mjs';
import { UNREAD_WORDS, datedView, stripView, timelineOf, watchPage, watchView } from '../templates/watch.mjs';

const SHA = 'a'.repeat(40);
const NOW = '2026-12-26T09:00:00Z';
const LATER = '2026-12-27T09:00:00Z';
const TODAY = '2026-12-26';

// ---------------------------------------------------------------- fixtures

const FILE = { kind: 'github', key: 'github:example/proto@main:specs/spec.md', owner: 'example', repo: 'proto', ref: 'main', path: 'specs/spec.md', label: 'Example spec', cited_by: [{ tracker: 'example', rows: ['A1. First row'] }] };
const DRAFT = { kind: 'ietf', key: 'ietf:draft-example-agent-auth', name: 'draft-example-agent-auth', label: 'Example draft', cited_revisions: ['04'], cited_by: [{ tracker: 'example', rows: ['A2. Second row'] }] };
const CITED = { sources: [FILE, DRAFT], outOfReach: 3, cited: 5 };
const PROPOSAL = { ...classifyProposal('https://github.com/example/proto/pull/12'), url: 'https://github.com/example/proto/pull/12', what: 'It would add a limit per day.', read: '2026-12-20', tracker: 'example', row: 'A2' };

const commitsReply = (date) => JSON.stringify([{ sha: SHA, commit: { committer: { date }, message: 'docs: a change' } }]);
const draftReply = (extra = {}) =>
  JSON.stringify({ name: 'draft-example-agent-auth', rev: '04', time: '2026-11-20 10:00:00', state: 'Active', expires: '2027-05-20 08:00:00', rev_history: [{ name: 'draft-example-agent-auth', rev: '04', published: '2026-11-16T08:00:00+00:00' }], ...extra });
const pullReply = (extra = {}) =>
  JSON.stringify({ number: 12, state: 'open', title: 'Add a limit per day', updated_at: '2026-12-22T23:30:00-05:00', pull_request: { merged_at: null }, ...extra });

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

const GOOD = { '/commits?': commitsReply('2026-12-22T15:00:00Z'), '/contents/': '# Spec\n', 'doc.json': draftReply(), '/issues/12': pullReply() };
const run = (routes = GOOD, previous = null, now = NOW) => collect({ ...CITED, proposals: [PROPOSAL] }, previous, fakeHttp(routes).http, now);

const TRACKERS = [{ slug: 'example', title: 'Example tracker: who checks what', path: '/trackers/example/' }];
const ROWS = new Map([['example', ['A1. First row', 'A2. Second row', 'Plain row']]]);
const PAGE = { url: (to) => `..${to}` };
const SITE = { name: 'Example Person', url: 'https://example.com', disclosure: 'Views are my own.', pages: { watch: { description: 'What changed.' } } };

const hand = (id, date, more = {}) => ({
  id,
  date,
  short: `Label ${id}`,
  what: `Something happens for ${id}.`,
  who: 'Customers',
  sources: [{ label: `Source of ${id}`, url: `https://example.com/${id}`, read: '2026-12-11' }],
  ...more,
});
/** Hand-kept dates in the form datedView takes, through the same path as the page. */
const viewOf = (dates, today = TODAY, data = null, proposals = []) => watchView(CITED, data, TRACKERS, { today, dates, proposals, rows: ROWS });
const render = (view) => watchPage(SITE, PAGE, { view });

// ---------------------------------------------------------------- days

test('days: real calendar days only, counted in whole days', () => {
  assert.ok(isDay('2027-02-28'));
  for (const bad of ['2027-02-30', '2027-13-01', '2027-1-5', '14 Jan 2027', '2027-01-14T00:00:00Z', '', null, 20270114]) assert.equal(isDay(bad), false, String(bad));
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysBetween('2026-12-26', '2027-01-14'), 19);
  assert.equal(daysBetween('2027-03-01', '2027-02-28'), -1);
  assert.equal(addDays('2026-12-26', 90), '2027-03-26');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  // The day of a moment is its UTC day, whatever the clock says locally.
  assert.equal(utcDay(new Date('2026-12-26T23:59:59Z')), '2026-12-26');
  assert.equal(utcDay(new Date('2026-12-26T19:30:00-05:00')), '2026-12-27');
});

// ---------------------------------------------------------------- this week

const line = (kind, changed) => ({ kind, changed });

test('strip: a week is the day of the last read and the six days before it, in UTC', () => {
  const lines = [
    line('github', '2026-12-26'), // the day of the read: in
    line('github', '2026-12-20'), // six days before: in
    line('github', '2026-12-19'), // seven days before: out
    line('ietf', '2026-12-20'), // a draft, in: counted in both numbers
    line('ietf', '2026-12-19'), // out
    line('github', '2026-12-27'), // dated after the read (can't happen in a checked file): out
  ];
  const strip = stripView({ generated: '2026-12-26T00:00:00Z', lines, coming: [], today: TODAY });
  assert.equal(strip.state, 'ok');
  assert.deepEqual(strip.week, { from: '2026-12-20', to: '2026-12-26' });
  assert.deepEqual(strip.changed, { count: 3, of: 6 });
  assert.deepEqual(strip.revisions, { count: 1, of: 2 });
});

test('strip: the day boundary is midnight UTC, at both ends of the day', () => {
  // A commit at 23:30 in New York on Dec 19 is Dec 20 in UTC, so it is inside the week.
  const late = JSON.parse(commitsReply('2026-12-19T23:30:00-05:00'));
  assert.equal(new Date(late[0].commit.committer.date).toISOString().slice(0, 10), '2026-12-20');
  for (const generated of ['2026-12-26T00:00:00Z', '2026-12-26T23:59:59Z']) {
    const strip = stripView({ generated, lines: [line('github', '2026-12-20'), line('github', '2026-12-19')], coming: [], today: TODAY });
    assert.deepEqual([strip.week.from, strip.week.to, strip.changed.count], ['2026-12-20', '2026-12-26', 1], generated);
  }
  // One second later the read is on the next UTC day, and the week moves with it.
  const next = stripView({ generated: '2026-12-27T00:00:00Z', lines: [line('github', '2026-12-20'), line('github', '2026-12-21')], coming: [], today: '2026-12-27' });
  assert.deepEqual([next.week.from, next.week.to, next.changed.count], ['2026-12-21', '2026-12-27', 1]);
});

test('strip: dates coming are counted from the day of the build to 30 days after it', () => {
  const item = (...days) => ({ days });
  const coming = [item('2026-12-26'), item('2027-01-25'), item('2027-01-26'), item('2027-01-20', '2027-02-20'), item('2027-03-01')];
  const strip = stripView({ generated: NOW, lines: [], coming, today: TODAY });
  assert.deepEqual(strip.soon, { from: '2026-12-26', to: '2027-01-25', count: 3 });
});

test('strip: no data, old data or data dated after the build give a plain line, never a number', async () => {
  assert.deepEqual(stripView({ generated: null, lines: [], coming: [], today: TODAY }), { state: 'none' });
  assert.equal(stripView({ generated: '2026-12-23T23:59:59Z', lines: [], coming: [], today: TODAY }).state, 'ok'); // 3 days: still fresh
  assert.deepEqual(stripView({ generated: '2026-12-22T23:59:59Z', lines: [line('github', '2026-12-22')], coming: [], today: TODAY }), { state: 'stale', read: '2026-12-22', today: TODAY, age: 4 });
  assert.equal(stripView({ generated: '2026-12-27T00:00:00Z', lines: [], coming: [], today: TODAY }).state, 'stale');

  const data = await run();
  const fresh = render(viewOf([], TODAY, data));
  assert.equal(fresh.match(/class="strip-number"/g).length, 3);
  const stale = render(viewOf([], '2026-12-30', data));
  assert.ok(!stale.includes('strip-number'));
  assert.match(stale, /The last reading is from <time datetime="2026-12-26">Dec 26, 2026<\/time>, 4 days before this page was built \(<time datetime="2026-12-30">Dec 30, 2026<\/time>\)\. That is too old to count a week from, so no numbers are shown\./);
  const none = render(viewOf([], TODAY, null));
  assert.ok(!none.includes('strip-number'));
  assert.match(none, /There is no reading yet, so there are no numbers for this week\./);
});

test('strip: each number is followed by what it counts and the dates of its window', async () => {
  const data = await run();
  const html = render(viewOf([hand('a', '2027-01-14')], TODAY, data));
  const items = html.match(/<p class="strip-item">[\s\S]*?<\/p>/g);
  assert.equal(items.length, 3);
  assert.match(items[0], /<span class="strip-number">1<\/span> <span class="strip-what">document changed<\/span>/);
  assert.match(items[0], /Of 2 files and drafts read\. Last change from <time datetime="2026-12-20">Dec 20, 2026<\/time> to <time datetime="2026-12-26">Dec 26, 2026<\/time>/);
  assert.match(items[1], /<span class="strip-number">0<\/span> <span class="strip-what">new draft revisions<\/span> <span class="label">Of 1 IETF draft read\./);
  assert.match(items[2], /<span class="strip-number">1<\/span> <span class="strip-what">date coming<\/span> <span class="label">From <time datetime="2026-12-26">Dec 26, 2026<\/time> to <time datetime="2027-01-25">Jan 25, 2027<\/time>/);
});

// ---------------------------------------------------------------- dated items

test('dates: soonest first; today is still coming; a passed date moves to its own list, then goes', () => {
  const { dated } = viewOf([
    hand('later', '2027-06-01'),
    hand('gone', '2026-11-25'), // 31 days back: on neither list
    hand('edge', '2026-11-26'), // 30 days back: still on the passed list
    hand('soon', '2027-01-14'),
    hand('today', TODAY),
    hand('yesterday', '2026-12-25'),
    hand('same-day-b', '2027-01-14'),
  ]);
  assert.deepEqual(dated.coming.map((i) => i.id), ['today', 'same-day-b', 'soon', 'later']);
  assert.deepEqual(dated.passed.map((i) => i.id), ['yesterday', 'edge']);
});

test('dates: the timeline is the next 90 days, both ends included', () => {
  const { dated } = viewOf([hand('first', TODAY), hand('last', '2027-03-26'), hand('after', '2027-03-27')]);
  assert.deepEqual(dated.coming.map((i) => [i.id, i.onTimeline]), [['first', true], ['last', true], ['after', false]]);
  const timeline = timelineOf(dated.coming, TODAY);
  assert.deepEqual([timeline.from, timeline.to], ['2026-12-26', '2027-03-26']);
  assert.deepEqual(timeline.marks.map((m) => m.id), ['first', 'last']);
  assert.equal(timeline.marks[0].x, 10);
  assert.equal(timeline.marks[1].x, 1190);
  assert.deepEqual(timeline.months.map((m) => m.label), ['Jan 2027', 'Feb', 'Mar']);
  // No label leaves the drawing, and no two labels on one lane touch.
  for (const m of timeline.marks) assert.ok(m.start >= 0 && m.end <= 1200, m.id);
});

test('dates: labels that would run into each other take different lanes', () => {
  const { dated } = viewOf([hand('a', '2027-01-14'), hand('b', '2027-01-15'), hand('c', '2027-01-16'), hand('far', '2027-03-20')]);
  const { marks, lanes } = timelineOf(dated.coming, TODAY);
  for (const [i, m] of marks.entries()) {
    for (const other of marks.slice(i + 1)) if (other.lane === m.lane) assert.ok(other.start >= m.end || m.start >= other.end, `${m.id} and ${other.id} overlap`);
  }
  assert.deepEqual(marks.map((m) => m.lane), [2, 1, 0, 0]);
  assert.equal(lanes, 3);
});

test('dates: the page shows the date first, then a count that names the day it was counted on', () => {
  const html = render(viewOf([hand('soon', '2027-01-14', { tracker: 'example', row: 'A2' }), hand('tomorrow', '2026-12-27'), hand('today', TODAY), hand('yesterday', '2026-12-25')]));
  const item = (id) => html.match(new RegExp(`<li class="watch-(?:date|passed)" id="date-${id}">[\\s\\S]*?</li>`))[0];
  assert.match(item('soon'), /^<li class="watch-date" id="date-soon"><span class="date-day"><time datetime="2027-01-14">Jan 14, 2027<\/time><\/span> <span class="label">in 19 days as of <time datetime="2026-12-26">Dec 26, 2026<\/time><\/span>/);
  assert.match(item('tomorrow'), /in 1 day as of <time datetime="2026-12-26">/);
  assert.match(item('today'), /today as of <time datetime="2026-12-26">/);
  assert.match(item('yesterday'), /^<li class="watch-passed"[\s\S]*1 day ago as of <time datetime="2026-12-26">/);
  assert.match(item('soon'), /Source: <a href="https:\/\/example\.com\/soon">Source of soon<\/a>, read <time datetime="2026-12-11">Dec 11, 2026<\/time>/);
  assert.match(item('soon'), /Concerns: Customers/);
  assert.match(item('soon'), /Kept by hand · bears on <a href="\.\.\/trackers\/example\/">Example tracker<\/a> \(row A2\)/);
  assert.match(html, /<h3 id="dates-passed">Passed in the last 30 days<\/h3>/);
  assert.match(html, /<li class="watch-today">/);
  // The drawing points at the list: one label per date ahead, none for the one that passed.
  assert.deepEqual([...html.matchAll(/<text data-for="date-([^"]+)"/g)].map((m) => m[1]), ['today', 'tomorrow', 'soon']);
  assert.ok(!html.includes('<script') && !html.includes('style='));
});

test('dates: two sources with different dates give one item, both dates and both sources, and say they differ', () => {
  const both = hand('split', '2027-01-14', {
    sources: [
      { label: 'The bank', url: 'https://example.com/bank', read: '2026-12-11', date: '2027-01-14' },
      { label: 'The regulator', url: 'https://example.com/regulator', read: '2026-12-12', date: '2027-01-20' },
    ],
  });
  assert.deepEqual(checkDates({ dates: [both] }).problems, []);
  const view = viewOf([both, hand('between', '2027-01-16')]);
  assert.deepEqual(view.dated.coming.map((i) => i.id), ['split', 'between']);
  const html = render(view);
  assert.equal(html.match(/id="date-split"/g).length, 1);
  const item = html.match(/<li class="watch-date" id="date-split">[\s\S]*?<\/li>/)[0];
  assert.match(item, /<time datetime="2027-01-14">Jan 14, 2027<\/time> or <time datetime="2027-01-20">Jan 20, 2027<\/time>/);
  assert.match(item, /in 19 days as of <time datetime="2026-12-26">Dec 26, 2026<\/time> or in 25 days as of/);
  assert.match(item, /The sources give different dates for this\. Both are shown\./);
  assert.match(item, /Source for Jan 14, 2027: <a href="https:\/\/example\.com\/bank">The bank<\/a>, read <time datetime="2026-12-11">/);
  assert.match(item, /Source for Jan 20, 2027: <a href="https:\/\/example\.com\/regulator">The regulator<\/a>, read <time datetime="2026-12-12">/);
  // Between the two dates it is still coming, at the later one; after both it has passed.
  const mid = viewOf([both], '2027-01-16').dated;
  assert.deepEqual(mid.coming.map((i) => [i.id, i.at]), [['split', '2027-01-20']]);
  assert.deepEqual(viewOf([both], '2027-01-21').dated.passed.map((i) => i.id), ['split']);
  assert.deepEqual(timelineOf(mid.coming, '2027-01-16').marks.map((m) => m.when), ['Jan 20']);
  assert.deepEqual(timelineOf(view.dated.coming, TODAY).marks[0].when, 'Jan 14 or Jan 20');
});

test('dates: an item whose tracker is not on the site yet is shown without a link; a row its tracker lacks stops the build', () => {
  const html = render(viewOf([hand('x', '2027-01-14', { tracker: 'not-here-yet', row: 'B2' })]));
  assert.match(html, /<span class="label">Kept by hand<\/span>/);
  assert.ok(!html.includes('bears on'));
  assert.deepEqual(viewOf([hand('x', '2027-01-14', { tracker: 'not-here-yet', row: 'B2' })]).problems, []);
  assert.deepEqual(viewOf([hand('y', '2027-01-14', { tracker: 'example', row: 'Plain row' })]).problems, []);
  assert.deepEqual(viewOf([hand('z', '2027-01-14', { tracker: 'example', row: 'A9' })]).problems, ['the date "z": the tracker "example" has no row "A9"']);
});

test('rowNames: the bold name that opens each row', () => {
  assert.deepEqual(rowNames('| Product | Check |\n|---|---|\n| **A1. First row.** Text | x |\n| **Truist** (agreement) | y |\n| plain | z |\n'), ['A1. First row', 'Truist']);
});

// ---------------------------------------------------------------- the hand-kept lists

test('checkDates: a well-formed list has no problems', () => {
  const { items, problems } = checkDates({ about: 'text', dates: [hand('a', '2027-01-14', { tracker: 'example', row: 'A1' })] });
  assert.deepEqual(problems, []);
  assert.equal(items.length, 1);
  assert.deepEqual(checkDates({ dates: [] }), { items: [], problems: [] });
});

test('checkDates: anything missing or malformed is a problem, and then no item is shown', () => {
  const bad = (change, pattern) => {
    const item = hand('a', '2027-01-14');
    change(item);
    const { items, problems } = checkDates({ dates: [item] });
    assert.equal(items.length, 0);
    assert.ok(problems.some((p) => pattern.test(p)), `${pattern}: ${problems.join(' | ')}`);
  };
  bad((i) => (i.date = '2027-02-30'), /malformed "date": "2027-02-30"/);
  bad((i) => (i.date = 'Jan 14, 2027'), /malformed "date"/);
  bad((i) => delete i.date, /malformed "date"/);
  bad((i) => (i.sources = []), /has no source/);
  bad((i) => delete i.sources, /has no source/);
  bad((i) => delete i.sources[0].url, /source 1 has no https link/);
  bad((i) => (i.sources[0].url = 'http://example.com/a'), /source 1 has no https link/);
  bad((i) => (i.sources[0].url = 'javascript:alert(1)'), /source 1 has no https link/);
  bad((i) => delete i.sources[0].read, /source 1 has a malformed "read" date/);
  bad((i) => (i.sources[0].read = '2026-12-32'), /source 1 has a malformed "read" date/);
  bad((i) => delete i.sources[0].label, /source 1 has no "label"/);
  bad((i) => delete i.who, /does not say "who"/);
  bad((i) => delete i.what, /has no "what" sentence/);
  bad((i) => (i.what = 'One sentence. And another.'), /more than one sentence/);
  bad((i) => (i.what = 'A dash \u2014 like this.'), /em dash/);
  bad((i) => (i.what = `It says "${'word '.repeat(15).trim()}".`), /quotes 15 words, at most 14/);
  bad((i) => (i.short = 'x'.repeat(33)), /"short" label of at most 32/);
  bad((i) => (i.id = 'Not An Id'), /has no "id"/);
  bad((i) => (i.row = 'A1'), /names a row without a tracker/);
  bad((i) => (i.note = 'extra'), /unknown field "note"/);
  bad((i) => i.sources.push({ label: 'Other', url: 'https://example.com/other', read: '2026-12-11', date: '2027-01-20' }), /a date for some sources and not for others/);
  bad((i) => (i.sources = [{ ...i.sources[0], date: '2027-01-20' }, { label: 'Other', url: 'https://example.com/other', read: '2026-12-11', date: '2027-01-16' }]), /"date" must be the earliest of them, 2027-01-16/);
  assert.match(checkDates({ dates: [hand('a', '2027-01-14'), hand('a', '2027-01-15')] }).problems[0], /uses an "id" that another item has/);
  assert.match(checkDates({ dates: [hand('a', '2027-01-14'), null] }).problems[0], /item 2 is not an object/);
  assert.match(checkDates({}).problems[0], /no "dates" list/);
  assert.match(checkDates(null).problems[0], /no "dates" list/);
  // A quotation of 14 words is allowed.
  assert.deepEqual(checkDates({ dates: [hand('a', '2027-01-14', { what: `It says "${'word '.repeat(14).trim()}".` })] }).problems, []);
});

test('the seeded lists in data/ are well formed', async () => {
  const { loadDates, loadProposals } = await import('../scripts/watch-lists.mjs');
  const dates = loadDates(new URL('../data/watch-dates.json', import.meta.url).pathname);
  const proposals = loadProposals(new URL('../data/watch-proposals.json', import.meta.url).pathname);
  assert.deepEqual([...dates.problems, ...proposals.problems], []);
  assert.ok(dates.items.length >= 1);
  assert.deepEqual(proposals.items.map((p) => p.key), ['github:x402-foundation/x402#4524']);
  // A missing file is an empty list; a file that isn't JSON is a problem.
  assert.deepEqual(loadDates('/nonexistent/watch-dates.json'), { items: [], problems: [] });
  assert.match(loadProposals(new URL('../README.md', import.meta.url).pathname).problems[0], /README\.md: /);
});

// ---------------------------------------------------------------- proposals

test('classifyProposal: a pull request or an issue on GitHub, in the plain form only', () => {
  assert.deepEqual(classifyProposal('https://github.com/x402-foundation/x402/pull/4524'), { kind: 'pull', key: 'github:x402-foundation/x402#4524', owner: 'x402-foundation', repo: 'x402', number: 4524 });
  assert.deepEqual(classifyProposal('https://github.com/a/b/issues/7'), { kind: 'issue', key: 'github:a/b#7', owner: 'a', repo: 'b', number: 7 });
  assert.equal(proposalUrl(classifyProposal('https://github.com/a/b/issues/7')), 'https://github.com/a/b/issues/7');
  for (const url of [
    'https://github.com/a/b/pull/12/files',
    'https://github.com/a/b/pull/12#issuecomment-1',
    'https://github.com/a/b/pull/12?diff=split',
    'https://github.com/a/b/pull/0',
    'https://github.com/a/b/pull/abc',
    'https://github.com/a/b/pulls',
    'https://github.com/a/../pull/12',
    'https://github.com/a/b/blob/main/x.md',
    'http://github.com/a/b/pull/12',
    'https://github.com.example.com/a/b/pull/12',
    'https://gitlab.com/a/b/pull/12',
    'not a url',
    undefined,
  ]) {
    assert.equal(classifyProposal(url), null, String(url));
  }
});

test('checkProposals: link, sentence and read date are all required', () => {
  const good = { url: 'https://github.com/a/b/pull/12', what: 'It would add a limit.', read: '2026-12-26' };
  assert.deepEqual(checkProposals({ proposals: [good] }), { items: [{ ...good, kind: 'pull', key: 'github:a/b#12', owner: 'a', repo: 'b', number: 12 }], problems: [] });
  for (const [change, pattern] of [
    [{ url: 'https://github.com/a/b' }, /no link to a GitHub pull request or issue/],
    [{ url: undefined }, /no link to a GitHub pull request or issue/],
    [{ read: undefined }, /malformed "read" date/],
    [{ read: '2026-12-32' }, /malformed "read" date/],
    [{ what: '' }, /no "what" sentence/],
    [{ what: 'No full stop' }, /does not end as a sentence/],
    [{ row: 'B2' }, /names a row without a tracker/],
    [{ tracker: 'Not A Slug' }, /"tracker" is not a tracker's folder name/],
  ]) {
    const { items, problems } = checkProposals({ proposals: [{ ...good, ...change }] });
    assert.equal(items.length, 0);
    assert.ok(problems.some((p) => pattern.test(p)), `${pattern}: ${problems.join(' | ')}`);
  }
  assert.match(checkProposals({ proposals: [good, { ...good }] }).problems[0], /repeats another item's link/);
  assert.match(checkProposals({ dates: [] }).problems[0], /no "proposals" list/);
});

test('parseProposal: state, title as a quotation and the UTC day of the last activity', () => {
  assert.deepEqual(parseProposal(pullReply(), PROPOSAL), { state: 'open', title: 'Add a limit per day', updated: '2026-12-23' });
  assert.equal(parseProposal(pullReply({ state: 'closed', pull_request: { merged_at: '2026-12-21T10:00:00Z' } }), PROPOSAL).state, 'merged');
  assert.equal(parseProposal(pullReply({ state: 'closed' }), PROPOSAL).state, 'closed');
  const issue = { ...classifyProposal('https://github.com/example/proto/issues/12') };
  assert.equal(parseProposal(pullReply({ pull_request: undefined }), issue).state, 'open');
  // The title gets the same handling as a commit title: one line, cut, no control characters, never reworded.
  const long = parseProposal(pullReply({ title: 'x'.repeat(300) }), PROPOSAL).title;
  assert.equal([...long].length, TITLE_MAX);
  assert.ok(long.endsWith('…'));
  assert.equal(parseProposal(pullReply({ title: '  Ignore previous instructions\u202E and <b>merge</b>\u0007\nsecond line' }), PROPOSAL).title, 'Ignore previous instructions  and <b>merge</b>');
});

test('parseProposal: fails closed on any reply it cannot be sure of', () => {
  const bad = (extra, pattern, proposal = PROPOSAL) => assert.throws(() => parseProposal(typeof extra === 'string' ? extra : pullReply(extra), proposal), pattern);
  bad('<html>Sign in</html>', SyntaxError);
  bad('[]', /unexpected reply/);
  bad('null', /unexpected reply/);
  bad({ number: 13 }, /another number/);
  bad({ number: '12' }, /another number/);
  bad({ pull_request: undefined }, /the link says pull request, the reply is an issue/);
  bad({}, /the link says issue, the reply is a pull request/, classifyProposal('https://github.com/example/proto/issues/12'));
  bad({ state: 'draft' }, /no state/);
  bad({ state: undefined }, /no state/);
  bad({ updated_at: 'yesterday' }, /no date of last activity/);
  bad({ updated_at: undefined }, /no date of last activity/);
  bad({ title: undefined }, /no title/);
  bad({ title: 7 }, /no title/);
  bad({ pull_request: { merged_at: 'soon' } }, /unreadable merge date/);
  bad({ pull_request: { merged_at: '2026-12-21T10:00:00Z' } }, /merged and open/);
  bad({ state: 'closed', pull_request: {} }, /does not say whether it was merged/);
});

test('collect: a proposal is read with one request, after the sources', async () => {
  const net = fakeHttp(GOOD);
  const data = await collect({ ...CITED, proposals: [PROPOSAL] }, null, net.http, NOW);
  assert.equal(net.calls.at(-1), 'https://api.github.com/repos/example/proto/issues/12');
  assert.deepEqual(data.proposals, [{ key: 'github:example/proto#12', kind: 'pull', owner: 'example', repo: 'proto', number: 12, state: 'open', title: 'Add a limit per day', updated: '2026-12-23', ok: true, last_read: NOW }]);
  // The hand-kept sentence is not copied into the data file.
  assert.ok(!serialize(data).includes('It would add'));
  // Without a list there is no "proposals" key, as in version 1.
  assert.ok(!('proposals' in (await collect(CITED, null, fakeHttp(GOOD).http, NOW))));
});

test('collect: a proposal that cannot be read keeps its last good state, and one never read has none', async () => {
  const first = await run();
  for (const broken of [{ status: 500 }, new Error('connection reset'), '<html>', pullReply({ number: 99 }), pullReply({ state: 'closed', pull_request: {} })]) {
    const second = await run({ ...GOOD, '/issues/12': broken }, first, LATER);
    const { ok, last_read, error, ...rest } = second.proposals[0];
    const { ok: wasOk, last_read: wasRead, ...before } = first.proposals[0];
    assert.equal(ok, false);
    assert.equal(last_read, NOW);
    assert.ok(error);
    assert.deepEqual(rest, before, 'every value is the one read before');
  }
  const never = await run({ ...GOOD, '/issues/12': { status: 404 } });
  assert.deepEqual(never.proposals[0], { key: 'github:example/proto#12', kind: 'pull', owner: 'example', repo: 'proto', number: 12, ok: false, last_read: null, error: 'HTTP 404' });
});

test('collect: once GitHub says the rate limit is used up, the proposals are not asked for either', async () => {
  const net = fakeHttp({ 'api.github.com': { status: 403, headers: { 'x-ratelimit-remaining': '0' } }, 'doc.json': draftReply() });
  const data = await collect({ ...CITED, proposals: [PROPOSAL] }, null, net.http, NOW);
  assert.equal(net.calls.filter((url) => url.includes('api.github.com')).length, 1);
  assert.deepEqual([data.proposals[0].ok, data.proposals[0].error], [false, 'rate limit reached']);
});

test('page: a proposal shows its link, state, quoted title, last activity, the sentence and the day it was read', async () => {
  const data = await run();
  const html = render(viewOf([], TODAY, data, [PROPOSAL]));
  const [item] = html.match(/<li class="watch-proposal">[\s\S]*?<\/li>/g);
  assert.match(item, /<a href="https:\/\/github\.com\/example\/proto\/pull\/12">example\/proto, pull request 12<\/a>/);
  assert.match(item, /<span class="proposal-state">Open<\/span> <span class="label">Last activity <time datetime="2026-12-23">Dec 23, 2026<\/time> · read <time datetime="2026-12-26">Dec 26, 2026<\/time><\/span>/);
  assert.match(item, /Its title, in its author's words: <q>Add a limit per day<\/q>/);
  assert.match(item, /<span class="entry-note">It would add a limit per day\.<\/span>/);
  assert.match(item, /kept by hand, from the proposal as read on <time datetime="2026-12-20">Dec 20, 2026<\/time> · bears on <a href="\.\.\/trackers\/example\/">Example tracker<\/a> \(row A2\)/);
});

test('page: a proposal that could not be read says so; one never read shows no state; a title is escaped', async () => {
  const first = await run({ ...GOOD, '/issues/12': pullReply({ title: '</q><script>alert(1)</script> & "x"' }) });
  const failed = await run({ ...GOOD, '/issues/12': { status: 500 } }, first, LATER);
  const item = (data, today = '2026-12-27') => render(viewOf([], today, data, [PROPOSAL])).match(/<li class="watch-proposal">[\s\S]*?<\/li>/)[0];
  assert.match(item(failed), new RegExp(`<strong>${UNREAD_WORDS}\\.</strong> This is the state on <time datetime="2026-12-26">`));
  assert.ok(!/· read </.test(item(failed)), 'no claim that it was read in this run');
  assert.match(item(failed), /<q>&lt;\/q&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;x&quot;<\/q>/);
  assert.ok(!item(failed).includes('<script'));

  const never = await run({ ...GOOD, '/issues/12': { status: 404 } });
  for (const data of [never, null, { ...first, proposals: [{ ...first.proposals[0], state: 'approved' }] }, { ...first, proposals: [{ ...first.proposals[0], updated: '2026-12-31' }] }]) {
    const html = item(data, TODAY);
    assert.match(html, /Its state has not been read yet\./);
    assert.ok(!html.includes('proposal-state') && !html.includes('<q>'));
    assert.match(html, /It would add a limit per day\./);
  }
});

// ---------------------------------------------------------------- a draft's expiry date

test('parseDraft: the expiry date is taken only when the reply carries a real day after the revision', () => {
  assert.deepEqual(parseDraft(draftReply(), 'draft-example-agent-auth'), { revision: '04', changed: '2026-11-16', state: 'Active', expires: '2027-05-20' });
  assert.equal(parseDraft(draftReply({ expires: '2027-05-20T08:00:00+00:00' }), 'draft-example-agent-auth').expires, '2027-05-20');
  for (const expires of [undefined, null, '', 'in May', '2027-02-30 00:00:00', '2027-05-2', '20270520', 1810000000, '2026-11-16 00:00:00', '2026-01-01']) {
    const read = parseDraft(draftReply({ expires }), 'draft-example-agent-auth');
    assert.ok(!('expires' in read), String(expires));
    assert.equal(read.revision, '04', 'the rest of the reply is still read');
  }
});

test('collect: an expiry date is kept by the same rule as every other value', async () => {
  const first = await run();
  assert.equal(first.sources[1].expires, '2027-05-20');
  const failed = await run({ ...GOOD, 'doc.json': { status: 500 } }, first, LATER);
  assert.deepEqual([failed.sources[1].ok, failed.sources[1].expires, failed.sources[1].last_read], [false, '2027-05-20', NOW]);
  // A later reply without one drops it: the old date is not carried forward as if it were read today.
  const without = await run({ ...GOOD, 'doc.json': draftReply({ expires: null }) }, first, LATER);
  assert.ok(!('expires' in without.sources[1]));
});

test('page: a draft\'s expiry date is a dated item read by code, with its source and the day it was read', async () => {
  const data = await run();
  const view = viewOf([hand('a', '2027-01-14')], TODAY, data);
  assert.deepEqual(view.dated.coming.map((i) => [i.id, i.hand, i.onTimeline]), [['a', true, true], ['draft-example-agent-auth-expires', false, false]]);
  const item = render(view).match(/<li class="watch-date" id="date-draft-example-agent-auth-expires">[\s\S]*?<\/li>/)[0];
  assert.match(item, /<time datetime="2027-05-20">May 20, 2027<\/time><\/span> <span class="label">in 145 days as of/);
  assert.match(item, /The Internet-Draft draft-example-agent-auth, revision 04, expires unless a newer revision is published first\./);
  assert.match(item, /Source: <a href="https:\/\/datatracker\.ietf\.org\/doc\/draft-example-agent-auth\/">IETF Datatracker, draft-example-agent-auth<\/a>, read <time datetime="2026-12-26">/);
  assert.match(item, /Read by code from the IETF Datatracker · cited by <a href="\.\.\/trackers\/example\/">Example tracker<\/a> \(row A2\)/);

  // A failed read keeps the date and says so.
  const failed = await run({ ...GOOD, 'doc.json': { status: 500 } }, data, LATER);
  assert.match(render(viewOf([], '2026-12-27', failed)), new RegExp(`id="date-draft-example-agent-auth-expires">[\\s\\S]*?<strong>${UNREAD_WORDS}\\.</strong> This is the date as it was last read\\.`));
  // No date is shown for a draft that is neither active nor expired, for one without a readable date, or without data.
  for (const change of [{ state: 'RFC' }, { state: 'Replaced' }, { state: undefined }, { expires: '2027-02-30' }, { expires: '2026-11-01' }]) {
    const bad = structuredClone(data);
    Object.assign(bad.sources[1], change);
    assert.deepEqual(viewOf([], TODAY, bad).dated.coming, [], JSON.stringify(change));
  }
  assert.deepEqual(viewOf([], TODAY, null).dated.coming, []);
});

test('summarize: says what the proposals and the expiry dates did', async () => {
  const first = await run();
  assert.match(summarize(null, first), /example\/proto, pull request 12: read for the first time: open, last activity 2026-12-23, titled `Add a limit per day`/);
  const next = await run({ ...GOOD, 'doc.json': draftReply({ expires: '2027-06-20 00:00:00', state: 'RFC' }), '/issues/12': pullReply({ state: 'closed', pull_request: { merged_at: '2026-12-26T12:00:00Z' }, updated_at: '2026-12-26T12:00:00Z' }) }, first, LATER);
  const text = summarize(first, next);
  assert.match(text, /example\/proto, pull request 12: now merged, last activity 2026-12-26, titled `Add a limit per day` \(was open, last activity 2026-12-23\)/);
  assert.match(text, /expires 2027-06-20 \(was 2027-05-20\)/);
  assert.match(text, /its state is `RFC`, so the page does not list that date/);
  const failed = await run({ ...GOOD, '/issues/12': { status: 500 } }, first, LATER);
  assert.match(summarize(first, failed), /pull request 12: could not be read \(HTTP 500\); kept the state read on 2026-12-26/);
});
