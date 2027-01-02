import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { alsoRead, closestText, collectQuotes, findQuote, foldForMatch } from '../scripts/source-watch.mjs';

const tracker = (dir, slug, body) => {
  mkdirSync(join(dir, slug), { recursive: true });
  writeFileSync(join(dir, slug, 'index.md'), body);
};

test('collectQuotes: quoted passages above "What changed", each with the sources its cell or line cites', () => {
  const dir = mkdtempSync(join(tmpdir(), 'source-watch-'));
  tracker(
    dir,
    'bank-terms',
    [
      'The agreement says "no agent may log in as you".[^a]',
      '',
      '## The table',
      '',
      '| Bank | Allows | Liable |',
      '|---|---|---|',
      '| **First Bank** (agreement, section 9)[^a][^a-next] | Agents "are prohibited from using your Login Credentials" | You "assume all risks and losses" |',
      '| **Two Sources** | It says "only through an Approved Method"[^b] | It says "stopping it is your responsibility"[^c] |',
      '| **No Note** | It says "nothing is cited here" | |',
      '',
      '## What changed',
      '',
      '- The page used to say "with a CDP API key".[^b]',
      '',
      '## Sources',
      '',
      '[^a]: First Bank agreement: https://bank.example/a.pdf',
      '[^a-next]: First Bank agreement, upcoming: https://bank.example/a-next.pdf',
      '[^b]: Second, page: https://bank.example/b',
      '[^c]: Third, page: https://bank.example/c',
    ].join('\n'),
  );
  const found = collectQuotes(dir).map((q) => [q.where, q.quote, q.urls.map((u) => u.split('/').at(-1)).join('+')]);
  assert.deepEqual(found, [
    ['text above the table', 'no agent may log in as you', 'a.pdf'],
    ['First Bank (agreement, section 9)', 'are prohibited from using your Login Credentials', 'a.pdf+a-next.pdf'],
    ['First Bank (agreement, section 9)', 'assume all risks and losses', 'a.pdf+a-next.pdf'],
    ['Two Sources', 'only through an Approved Method', 'b'],
    ['Two Sources', 'stopping it is your responsibility', 'c'],
  ]);
});

test('findQuote: word for word, whatever the quotes, ligatures, hyphens and line breaks look like', () => {
  assert.equal(findQuote('You are “cautioned” against it', ['Intro\nyou are "cautioned"\nagainst it. More']), 'found');
  assert.equal(findQuote('Definitions of the agent’s access', ['Deﬁnitions of the agent\'s ac-\ncess']), 'found');
  assert.equal(findQuote('at your own risk', ['AT YOUR OWN RISK']), 'found');
  assert.equal(findQuote('in one of two', [undefined, 'it is in one of two texts']), 'found');
  assert.equal(findQuote('must track', ['you should track']), 'missing');
  assert.equal(findQuote('any words', [undefined, '']), 'unchecked');
  assert.equal(findQuote('it charges the customer a second time.', ['it charges the customer a second time; then']), 'found');
  assert.equal(findQuote('not in the one we read', ['other words', undefined]), 'unchecked');
  assert.equal(foldForMatch('A\u00ADB  \n c—d'), 'ab c-d');
});

test('findQuote: a raw Markdown file keeps a link\'s words and loses its emphasis marks', () => {
  assert.equal(findQuote('signed by the buyer and settled directly onchain', ['Every payload is **signed by the buyer** and settled [directly onchain](https://x.example/a_(b)).']), 'found');
  assert.equal(findQuote('the agent_id field', ['the `agent_id` field']), 'found');
});

test('closestText: the stretch of the source that shares the most words with a passage that is gone', () => {
  const near = closestText('payments under your threshold go through alone', ['Intro text here.\nWith the setting on, payments under your spending limit go through without asking.\nOther words follow.']);
  assert.ok(near.share > 0.5 && near.share < 1);
  assert.match(near.text, /payments under your spending limit go through/);
  assert.equal(closestText('anything', [undefined, '']), null);
});

test('alsoRead: a paper quoted from its arXiv abstract page is also read as the PDF', () => {
  assert.deepEqual(alsoRead('https://arxiv.org/abs/2610.35835'), ['https://arxiv.org/pdf/2610.35835']);
  assert.deepEqual(alsoRead('https://arxiv.org/abs/2610.35835v2'), ['https://arxiv.org/pdf/2610.35835v2']);
  assert.deepEqual(alsoRead('https://bank.example/a.pdf'), []);
});

test('collectQuotes: a quoted search term between two quotations does not turn the words between them into one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'source-watch-'));
  tracker(dir, 'identity', ['| Row | Cell |', '|---|---|', '| **A** | The page does not define "trusted" or "known". Providers are "certified AI platforms that have been onboarded"[^s] and "GET https\\://x.example/keys/{keyId}"[^s] |', '', '[^s]: Spec: https://x.example/spec'].join('\n'));
  assert.deepEqual(collectQuotes(dir).map((q) => q.quote), ['trusted', 'certified AI platforms that have been onboarded', 'GET https://x.example/keys/{keyId}']);
});
