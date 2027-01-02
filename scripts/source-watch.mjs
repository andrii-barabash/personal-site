// Weekly source check for the trackers, run by .github/workflows/source-watch.yml.
//
// Reads every source note in content/trackers/*/index.md, fetches each link,
// keeps its text, and compares it with the copy from the last run. For each
// source whose text changed it opens an issue labelled "source-watch" (or adds
// a comment to the open one), and it keeps one issue, "Source watch: weekly
// report", with the whole run. Nothing on the site changes. See "Source watch"
// in the README.
//
//   node scripts/source-watch.mjs <last run's folder> <this run's folder> [--dry-run] [--sources <file.json>]
//
// --dry-run prints the issues instead of filing them (also the default when
// GITHUB_TOKEN isn't set). --sources replaces the trackers' notes with a JSON
// list of { url, label, trackers } (for testing).

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const TRACKERS = 'content/trackers';
const LABEL = 'source-watch';
const REPORT_TITLE = 'Source watch: weekly report';
const TIMEOUT_MS = 25_000;
const MAX_LINES = 15; // changed lines shown per side in an issue
const MAX_LINE = 300; // characters shown per changed line

// Each tracker note looks like:
// [^citi]: Citi Online User Agreement (last updated November 2026), section H: https://www.citi.com/...
export function collectSources(dir = TRACKERS) {
  const byUrl = new Map();
  for (const slug of readdirSync(dir)) {
    const file = join(dir, slug, 'index.md');
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\[\^[^\]]+\]:\s*(.*?):?\s*(https?:\/\/\S+)\s*$/);
      if (!m) continue;
      const url = m[2];
      const entry = byUrl.get(url) ?? { url, labels: [], trackers: [] };
      if (m[1] && !entry.labels.includes(m[1])) entry.labels.push(m[1]);
      if (!entry.trackers.includes(slug)) entry.trackers.push(slug);
      byUrl.set(url, entry);
    }
  }
  return [...byUrl.values()];
}

// Every quoted passage a tracker shows above its "What changed" heading, with the sources the
// same line cites. A line that cites two or three sources (a row whose agreement has a current
// and an upcoming version, say) is checked against all of them: the passage must be in one.
// Lines under "What changed" are history and may quote words a source no longer has.
export function collectQuotes(dir = TRACKERS) {
  const quotes = [];
  for (const slug of readdirSync(dir)) {
    const file = join(dir, slug, 'index.md');
    if (!existsSync(file)) continue;
    const lines = readFileSync(file, 'utf8').split('\n');
    const urlOf = new Map();
    for (const line of lines) {
      const m = line.match(/^\[\^([^\]]+)\]:\s*(.*?):?\s*(https?:\/\/\S+)\s*$/);
      if (m) urlOf.set(m[1], m[3]);
    }
    const end = lines.findIndex((l) => /^##\s+What changed\s*$/.test(l));
    for (const line of end === -1 ? lines : lines.slice(0, end)) {
      if (/^\[\^[^\]]+\]:/.test(line)) continue;
      const cited = (text) => [...new Set([...text.matchAll(/\[\^([^\]]+)\]/g)].map((m) => urlOf.get(m[1])).filter(Boolean))];
      const urls = cited(line);
      if (!urls.length) continue;
      const where = line.startsWith('|') ? line.split('|')[1].replace(/\*\*|\[\^[^\]]+\]/g, '').trim().slice(0, 80) : 'text above the table';
      // In a table row, a cell with its own notes is checked against those; a cell with none, against the row's.
      const parts = line.startsWith('|') ? line.split('|').slice(1, -1) : [line];
      for (const part of parts) {
        const own = cited(part);
        // Pair the quote marks first, then drop the short ones: a search term such as "MUST" is quoted too, and
        // skipping it before pairing would take the words between two quotations for a quotation.
        for (const m of part.matchAll(/"([^"]*)"/g)) {
          const quote = m[1].replace(/\\([:_*#\[\]()])/g, '$1');
          if (quote.trim().length >= 6 && quote === quote.trim()) quotes.push({ tracker: slug, where, quote, urls: own.length ? own : urls });
        }
      }
    }
  }
  return quotes;
}

// The same words can differ in form between a tracker and a fetched page or PDF: curly or straight
// quotes, a ligature, a soft hyphen, a line break in the middle. Fold those away before comparing.
export function foldForMatch(text) {
  return text
    .normalize('NFKC')
    // A Markdown file read raw: a link keeps its words, and emphasis and code marks go.
    .replace(/\[([^\]\n]*)\]\((?:[^()\n]|\([^()\n]*\))*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201F\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\u00AD/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// "found" when the passage is in one of the texts; spaces and hyphens are ignored on a second try,
// since a PDF turned into text can split, join or hyphenate words at line ends. A full stop or comma
// that closes the passage is not part of it. "unchecked" when it isn't found and one of its sources
// couldn't be read: it may be in that one.
export function findQuote(quote, texts) {
  const readable = texts.filter((t) => typeof t === 'string' && t.length);
  const q = foldForMatch(quote).replace(/[.,;:]+$/, '');
  const tight = (text) => text.replace(/[ -]/g, ''); // also without hyphens: a PDF hyphenates at line ends
  for (const t of readable) {
    const f = foldForMatch(t);
    if (f.includes(q) || tight(f).includes(tight(q))) return 'found';
  }
  if (readable.length < texts.length || !readable.length) return 'unchecked';
  return 'missing';
}

// For a passage that wasn't found: the stretch of a source that shares the most words with it, so a
// reader can tell a changed sentence from a passage the page never had in this form.
export function closestText(quote, texts) {
  const want = foldForMatch(quote).split(' ').filter(Boolean);
  if (!want.length) return null;
  const need = new Map();
  for (const w of want) need.set(w, (need.get(w) ?? 0) + 1);
  let best = null;
  for (const t of texts) {
    if (typeof t !== 'string' || !t.length) continue;
    const words = foldForMatch(t).split(' ');
    const size = want.length + Math.max(2, Math.ceil(want.length / 4));
    const have = new Map();
    let score = 0;
    for (let i = 0; i < words.length; i++) {
      const add = words[i];
      if (need.has(add)) {
        have.set(add, (have.get(add) ?? 0) + 1);
        if (have.get(add) <= need.get(add)) score++;
      }
      const out = i - size;
      if (out >= 0 && need.has(words[out])) {
        if (have.get(words[out]) <= need.get(words[out])) score--;
        have.set(words[out], have.get(words[out]) - 1);
      }
      if (!best || score > best.score) best = { score, end: i, words, size };
    }
  }
  if (!best) return null;
  const from = Math.max(0, best.end - best.size + 1);
  return { share: best.score / want.length, text: best.words.slice(from, best.end + 1).join(' ') };
}

// Where else a source's full words are: an arXiv abstract page has only the abstract, so a passage
// quoted from the paper is also looked for in the paper's PDF.
export function alsoRead(url) {
  const m = url.match(/^https:\/\/arxiv\.org\/abs\/([\w.\/-]+?)(v\d+)?$/);
  return m ? [`https://arxiv.org/pdf/${m[1]}${m[2] ?? ''}`] : [];
}

// A file on GitHub is compared as the file itself, not the page around it.
export function fetchableUrl(url) {
  const m = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
  return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}` : url;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };

export function htmlToText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/?(p|div|li|ul|ol|h[1-6]|tr|td|th|table|section|article|header|footer|nav|main|aside|blockquote|pre|dt|dd|figure|figcaption)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code) => {
      if (code[0] === '#') {
        const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : all;
      }
      return ENTITIES[code.toLowerCase()] ?? all;
    });
}

export function normalize(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function pdfToText(bytes) {
  const dir = join(tmpdir(), `source-watch-${process.pid}`);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'doc.pdf');
  writeFileSync(file, bytes);
  return execFileSync('pdftotext', ['-q', file, '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

async function fetchText(url) {
  const res = await fetch(fetchableUrl(url), {
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      accept: 'text/html,application/xhtml+xml,application/pdf,text/plain;q=0.9,*/*;q=0.8',
      'accept-language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get('content-type') ?? '';
  if (type.includes('pdf') || bytes.subarray(0, 5).toString('latin1') === '%PDF-') return normalize(pdfToText(bytes));
  const text = bytes.toString('utf8');
  // A firewall's refusal served with status 200 is not the source.
  if (text.length < 4000 && /The requested URL was rejected|Request Rejected|Access Denied/i.test(text)) throw new Error('refused by the site');
  return normalize(type.includes('html') || /<html|<body|<div/i.test(text.slice(0, 4000)) ? htmlToText(text) : text);
}

// Lines that are in one text more often than in the other, in order.
export function diffLines(before, after) {
  const count = (lines) => lines.reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map());
  const a = before.split('\n');
  const b = after.split('\n');
  const ca = count(a);
  const cb = count(b);
  const only = (lines, mine, theirs) => {
    const left = new Map();
    return lines.filter((l) => {
      const extra = (mine.get(l) ?? 0) - (theirs.get(l) ?? 0);
      const used = left.get(l) ?? 0;
      if (used >= extra) return false;
      left.set(l, used + 1);
      return true;
    });
  };
  return { removed: only(a, ca, cb), added: only(b, cb, ca) };
}

const idOf = (url) => createHash('sha256').update(url).digest('hex').slice(0, 16);
const hashOf = (text) => createHash('sha256').update(text).digest('hex');
const labelOf = (s) => (s.labels[0] ?? s.url).slice(0, 180);
const lineCount = (n) => `${n} line${n === 1 ? '' : 's'}`;
const clip = (line) => (line.length > MAX_LINE ? `${line.slice(0, MAX_LINE)}…` : line);
const quoteLines = (lines) => lines.slice(0, MAX_LINES).map((l) => `> ${clip(l)}`).join('\n') + (lines.length > MAX_LINES ? `\n\n…and ${lines.length - MAX_LINES} more.` : '');

function changeBody(s, diff, date) {
  return [
    `**${labelOf(s)}**`,
    `${s.url}`,
    `Cited by: ${s.trackers.map((t) => `/trackers/${t}/`).join(', ')}`,
    '',
    `The weekly source check on ${date} found the text changed since the last run (${lineCount(diff.removed.length)} gone, ${diff.added.length} new). Lines are compared after the page is turned into plain text, so a change can also be layout or boilerplate.`,
    '',
    diff.removed.length ? `**Gone**\n\n${quoteLines(diff.removed)}` : '**Gone:** nothing',
    '',
    diff.added.length ? `**New**\n\n${quoteLines(diff.added)}` : '**New:** nothing',
    '',
    'Next: re-read the source, compare the tracker\'s cells with it, and update the tracker in a pull request (with a dated entry under "What changed"). Close this issue when the tracker matches, or with a note if the change doesn\'t touch it.',
  ].join('\n');
}

async function github(method, path, body, tries = 3) {
  const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status >= 500 && tries > 1) {
    // GitHub's own error: wait and ask again, so one bad answer doesn't lose the run.
    await new Promise((r) => setTimeout(r, 5000));
    return github(method, path, body, tries - 1);
  }
  if (!res.ok && !(method === 'POST' && path === '/labels' && res.status === 422)) {
    throw new Error(`${method} ${path}: HTTP ${res.status} ${await res.text()}`);
  }
  return res.status === 204 ? null : res.json();
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run') || !process.env.GITHUB_TOKEN;
  const explain = args.includes('--explain');
  const sourcesAt = args.indexOf('--sources');
  const [prevDir, outDir] = args.filter((a, i) => !a.startsWith('--') && (sourcesAt < 0 || i !== sourcesAt + 1));
  if (!outDir) throw new Error('usage: node scripts/source-watch.mjs <last run folder> <this run folder> [--dry-run]');
  const sources = sourcesAt >= 0 ? JSON.parse(readFileSync(args[sourcesAt + 1], 'utf8')) : collectSources();
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

  const prevIndex = prevDir && existsSync(join(prevDir, 'index.json')) ? JSON.parse(readFileSync(join(prevDir, 'index.json'), 'utf8')) : {};
  mkdirSync(join(outDir, 'texts'), { recursive: true });

  const index = {};
  const liveText = new Map(); // url -> the text fetched in this run (never last week's copy)
  const changed = [];
  const failed = [];
  const fresh = [];
  for (const s of sources) {
    const id = idOf(s.url);
    const prev = prevIndex[id];
    const prevText = prev && existsSync(join(prevDir, 'texts', `${id}.txt`)) ? readFileSync(join(prevDir, 'texts', `${id}.txt`), 'utf8') : null;
    let text = null;
    let error = null;
    try {
      text = await fetchText(s.url);
      if (!text) throw new Error('no text');
    } catch (e) {
      error = e.name === 'TimeoutError' ? 'timed out' : e.message;
    }
    const entry = { url: s.url, labels: s.labels, trackers: s.trackers, checked: date };
    if (text) {
      liveText.set(s.url, text);
      writeFileSync(join(outDir, 'texts', `${id}.txt`), text);
      Object.assign(entry, { status: 'ok', sha256: hashOf(text), chars: text.length, since: prev?.sha256 === hashOf(text) ? prev.since : date });
      if (!prevText) fresh.push(s);
      else if (hashOf(prevText) !== entry.sha256) changed.push({ s, diff: diffLines(prevText, text) });
    } else {
      // Keep the last good copy, so next week still has something to compare with.
      if (prevText) writeFileSync(join(outDir, 'texts', `${id}.txt`), prevText);
      Object.assign(entry, { status: 'failed', error, sha256: prev?.sha256 ?? null, since: prev?.since ?? null, lastGood: prev?.status === 'ok' ? prev.checked : prev?.lastGood ?? null });
      failed.push({ s, error, kept: Boolean(prevText) });
    }
    index[id] = entry;
    console.log(`${entry.status === 'ok' ? 'ok    ' : 'FAILED'} ${s.url}${error ? ` (${error})` : ''}`);
  }
  writeFileSync(join(outDir, 'index.json'), JSON.stringify(index, null, 2));

  // File or update an issue per changed source.
  const issues = new Map();
  if (!dryRun) {
    await github('POST', '/labels', { name: LABEL, color: '2B5BD7', description: 'A tracker source changed (weekly source check)' });
    for (const issue of await github('GET', `/issues?labels=${LABEL}&state=open&per_page=100`)) issues.set(issue.title, issue);
  }
  const lines = [];
  for (const { s, diff } of changed) {
    const title = `Source changed: ${labelOf(s)}`.slice(0, 250);
    const body = changeBody(s, diff, date);
    let number = '';
    if (dryRun) {
      console.log(`\n--- would file: ${title}\n${body}\n`);
    } else if (issues.has(title)) {
      number = issues.get(title).number;
      await github('POST', `/issues/${number}/comments`, { body });
    } else {
      number = (await github('POST', '/issues', { title, body, labels: [LABEL] })).number;
    }
    lines.push(`- [${labelOf(s)}](${s.url}) (${s.trackers.join(', ')}): ${lineCount(diff.removed.length)} gone, ${diff.added.length} new${number ? `, #${number}` : ''}`);
  }

  // Every quoted passage above "What changed", looked for in this run's text of the sources its line cites.
  const quotes = sourcesAt >= 0 ? [] : collectQuotes();
  const extraText = new Map(); // url -> text read only for the quotes (a paper's PDF behind its abstract page)
  // One text per cited source: its own, with the paper's PDF added when there is one. Unread stays undefined.
  const textsFor = (q) => q.urls.map((u) => {
    const parts = [liveText.get(u), ...alsoRead(u).map((x) => extraText.get(x))].filter((t) => typeof t === 'string' && t.length);
    return parts.length ? parts.join('\n') : undefined;
  });
  for (const q of quotes) {
    if (findQuote(q.quote, q.urls.map((u) => liveText.get(u))) === 'found') continue;
    for (const extra of q.urls.flatMap(alsoRead)) {
      if (extraText.has(extra)) continue;
      try {
        extraText.set(extra, await fetchText(extra));
        console.log(`ok     ${extra} (for quotes)`);
      } catch (e) {
        extraText.set(extra, null);
        console.log(`FAILED ${extra} (for quotes: ${e.message})`);
      }
    }
  }
  const quoteResults = quotes.map((q) => ({ ...q, result: findQuote(q.quote, textsFor(q)) }));
  if (explain) {
    for (const q of quoteResults.filter((x) => x.result === 'missing')) {
      const near = closestText(q.quote, textsFor(q));
      console.log(`\nNOT FOUND ${q.tracker} | ${q.where}\n  quote:   ${q.quote}\n  closest: ${near ? `${Math.round(near.share * 100)}% of its words: ${near.text}` : 'nothing'}\n  sources: ${q.urls.join(' ')}`);
    }
    for (const s of sources.filter((x) => liveText.has(x.url) && liveText.get(x.url).length < 1500)) console.log(`\nSHORT TEXT (${liveText.get(s.url).length} characters) ${s.url}\n  ${liveText.get(s.url).slice(0, 300).replace(/\n/g, ' / ')}`);
  }
  writeFileSync(join(outDir, 'quotes.json'), JSON.stringify(quoteResults, null, 2));
  const tally = (result) => quoteResults.filter((q) => q.result === result);
  const nameOf = (url) => labelOf(sources.find((s) => s.url === url) ?? { url, labels: [] });
  const quoteLine = (q) => `- ${q.tracker}, ${q.where}: "${clip(q.quote)}" (${q.urls.map((u) => `[${nameOf(u)}](${u})`).join('; ')})`;

  const ok = sources.length - failed.length;
  const report = [
    `Run of ${date}: ${sources.length} sources cited by ${new Set(sources.flatMap((s) => s.trackers)).size} trackers. Fetched ${ok}: ${ok - changed.length - fresh.length} unchanged, ${changed.length} changed, ${fresh.length} read for the first time. ${failed.length} couldn't be fetched.`,
    '',
    '### Changed',
    '',
    lines.length ? lines.join('\n') : 'Nothing.',
    '',
    '### Couldn\'t be fetched',
    '',
    failed.length
      ? failed.map(({ s, error, kept }) => `- [${labelOf(s)}](${s.url}) (${s.trackers.join(', ')}): ${error}${kept ? '; last good copy kept' : '; no copy yet'}`).join('\n') + '\n\nThese stay on the monthly read by hand.'
      : 'None.',
    '',
    '### Quoted words',
    '',
    `${quoteResults.length} quoted passages stand above "What changed" in the trackers. Each was looked for, word for word, in the text fetched in this run from the sources its line cites: ${tally('found').length} found, ${tally('missing').length} not found, ${tally('unchecked').length} not checked because none of its sources could be fetched.`,
    '',
    tally('missing').length ? `**Not found**\n\n${tally('missing').map(quoteLine).join('\n')}\n\nA passage can be missing because the source changed, because the page shows it only after a click, or because the PDF's text breaks it up. Read the source before changing the tracker.` : '**Not found:** none.',
    '',
    tally('unchecked').length ? `**Not checked**\n\n${tally('unchecked').map(quoteLine).join('\n')}` : '**Not checked:** none.',
    '',
    '### Read for the first time',
    '',
    fresh.length ? fresh.map((s) => `- [${labelOf(s)}](${s.url})`).join('\n') : 'None.',
    '',
    `This issue is rewritten by each run of the weekly source check (.github/workflows/source-watch.yml). Each changed source has its own issue labelled \`${LABEL}\`.`,
  ].join('\n');
  writeFileSync(join(outDir, 'report.md'), report);
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, `# ${REPORT_TITLE}\n\n${report}\n`);

  if (dryRun) {
    console.log(`\n--- would set "${REPORT_TITLE}":\n${report}`);
  } else {
    const open = issues.get(REPORT_TITLE);
    if (open) await github('PATCH', `/issues/${open.number}`, { body: report });
    else await github('POST', '/issues', { title: REPORT_TITLE, body: report, labels: [LABEL] });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
