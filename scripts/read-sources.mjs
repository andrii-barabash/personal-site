// Research reader (branch only, never merged): fetches each source in a list and prints the
// paragraphs that speak to a tracker's questions, so they can be read from the run's log.
// Usage: node scripts/read-sources.mjs <list.json>
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { htmlToText } from './source-watch.mjs';

const TOPICS = {
  approval: /authori[sz]|consent|approv|confirm|mandate|instruction|authenticat/i,
  limits: /limit|cap\b|capped|threshold|scope of authority|bounded|permission|least privilege|guardrail/i,
  stop: /kill.?switch|override|suspend|terminat|revoke|revocation|intervene|circuit breaker|pause|deactivat/i,
  records: /record|log\b|logs\b|logging|audit|evidence|traceab|retain|retention/i,
  liability: /liab|responsib|accountab|redress|dispute|unauthori[sz]ed|loss|refund|reimburs/i,
  comment: /comment|respon(se|d)|feedback|deadline|submit|submission|consultation|views|by \d{1,2} [A-Z][a-z]+|no later than/i,
  status: /binding|does not establish|not (a )?(rule|regulation)|voluntary|non-?prescriptive|supervisory expectation|enforceable|guidance|effective|in force|sandbox|pilot/i,
};
const AGENT = /agent/i;

function paragraphs(bytes, type) {
  if (type.includes('pdf') || bytes.subarray(0, 5).toString('latin1') === '%PDF-') {
    const dir = join(tmpdir(), `read-${process.pid}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'd.pdf'), bytes);
    const raw = execFileSync('pdftotext', ['-q', join(dir, 'd.pdf'), '-'], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
    return { kind: 'pdf', paras: raw.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean), links: [] };
  }
  const html = bytes.toString('utf8').replace(/\r?\n/g, ' ');
  const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((m) => ({ href: m[1], text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }))
    .filter((l) => /agent|artificial|\bAI\b|\.pdf|consult|guidance|discussion|framework|statement|approach|meity|mygov/i.test(`${l.href} ${l.text}`)).sort((x, y) => Number(/agent/i.test(`${y.href} ${y.text}`)) - Number(/agent/i.test(`${x.href} ${x.text}`)));
  return { kind: 'html', paras: htmlToText(html).split('\n').map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => p.length > 30), links };
}

const list = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const s of list) {
  console.log(`\n@@@ SOURCE ${s.id} ${s.url}`);
  try {
    const res = await fetch(s.url, { redirect: 'follow', signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'text/html,application/xhtml+xml,application/pdf,*/*;q=0.8', 'accept-language': 'en-US,en;q=0.9' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    const { kind, paras, links } = paragraphs(bytes, res.headers.get('content-type') ?? '');
    const agentParas = paras.filter((p) => AGENT.test(p)).length;
    console.log(`@@ OK ${kind} final=${res.url} paragraphs=${paras.length} with_agent=${agentParas} chars=${paras.join(' ').length}`);
    console.log('@@ HEAD');
    for (const p of paras.slice(0, s.head ?? 14)) console.log(`   ${p.slice(0, 300)}`);
    const aboutAgents = s.allAgent || agentParas > paras.length / 5;
    const seen = new Set();
    for (const [topic, re] of Object.entries(TOPICS)) {
      const hits = paras.map((p, i) => ({ p, i })).filter(({ p }) => re.test(p) && (aboutAgents || AGENT.test(p)) && p.length > 60)
        .map((h) => ({ ...h, score: (h.p.match(new RegExp(re.source, 'gi')) ?? []).length + (AGENT.test(h.p) ? 2 : 0) }))
        .sort((a, b) => b.score - a.score).slice(0, s.top ?? 7).sort((a, b) => a.i - b.i);
      console.log(`@@ TOPIC ${topic} (${hits.length})`);
      for (const h of hits) console.log(`   [${h.i}${seen.has(h.i) ? ' again' : ''}] ${seen.has(h.i) ? h.p.slice(0, 80) + '…' : h.p.slice(0, 2200)}`), seen.add(h.i);
    }
    for (const l of links.filter((x) => /\.pdf/i.test(x.href)).slice(0, 8)) console.log(`@@ PDF ${l.text.slice(0, 90)} -> ${l.href}`);
    if (s.grep) {
      const re = new RegExp(s.grep, 'i');
      console.log(`@@ GREP ${s.grep}`);
      for (const [i, p] of paras.entries()) if (re.test(p)) console.log(`   [${i}] ${p.slice(0, 2200)}`);
    }
    if (links.length && (s.links ?? 30) > 0) {
      console.log('@@ LINKS');
      for (const l of links.slice(0, s.links ?? 30)) console.log(`   ${l.text.slice(0, 110)} -> ${l.href}`);
    }
  } catch (e) {
    console.log(`@@ FAILED ${e.name === 'TimeoutError' ? 'timed out' : e.message}`);
  }
}
