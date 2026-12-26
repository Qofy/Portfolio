// Measures the holdout set and runtime cost in Node. Browser timings will differ.
// Run: npx tsx scripts/bench-chatbot.ts
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { createEmbedder } from '../src/lib/chatbot/embedder';
import { rankQuery } from '../src/lib/chatbot/pipeline';
import { keywordRank } from '../src/lib/chatbot/lexical';
import { decide } from '../src/lib/chatbot/validator';
import { normalizeQuery, isValidLength } from '../src/lib/chatbot/normalize';
import { CHATBOT_CONFIG } from '../src/lib/chatbot/config';
import type { Decision, EmbeddingIndex, KnowledgeBase, KnowledgeEntry, RankedEntry } from '../src/lib/chatbot/types';

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const index = read<EmbeddingIndex>('src/data/chatbot/embeddings.json');
const kb = read<KnowledgeBase>('src/data/chatbot/knowledge.json');
const cases = read<{ query: string; expect: string }[]>(process.argv[2] ?? 'scripts/chatbot-eval/holdout.json');
const entries = new Map<string, KnowledgeEntry>(kb.entries.map((e) => [e.id, e]));
const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);
const pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * p)].toFixed(1);

const score = (rows: { expect: string; decision: Decision }[]) => {
  const correct = rows.filter(({ expect, decision }) =>
    expect === 'reject' ? decision.kind !== 'answer' : decision.kind === 'answer' && decision.entryId === expect).length;
  const falseAccepts = rows.filter(({ expect, decision }) => expect === 'reject' && decision.kind === 'answer').length;
  return `correct ${correct}/${rows.length}, false accepts ${falseAccepts}`;
};

const main = async () => {
  const before = process.memoryUsage().heapUsed;
  const loadStart = performance.now();
  const embed = await createEmbedder('public/models/');
  console.log(`Model load: ${(performance.now() - loadStart).toFixed(0)} ms, heap +${mb(process.memoryUsage().heapUsed - before)} MB`);

  const embedMs: number[] = [];
  const rankMs: number[] = [];
  const semantic: { expect: string; decision: Decision }[] = [];
  const keyword: { expect: string; decision: Decision }[] = [];
  for (const { query, expect } of cases) {
    const valid = isValidLength(query, CHATBOT_CONFIG.maxQueryLength);
    const normalized = normalizeQuery(query);
    let ranked: RankedEntry[] = [];
    if (valid) {
      const t0 = performance.now();
      const vector = await embed(query.trim());
      const t1 = performance.now();
      ranked = rankQuery(vector, normalized, index, entries);
      rankMs.push(performance.now() - t1);
      embedMs.push(t1 - t0);
    }
    const decideWith = (r: RankedEntry[], t: typeof CHATBOT_CONFIG.thresholds) =>
      valid ? decide(normalized, r, entries, t) : ({ kind: 'refuse', reason: 'unknown' } as Decision);
    semantic.push({ expect, decision: decideWith(ranked, CHATBOT_CONFIG.thresholds) });
    const kwRanked = valid ? keywordRank(normalized, entries, CHATBOT_CONFIG.keywordBonus, CHATBOT_CONFIG.topK) : [];
    keyword.push({ expect, decision: decideWith(kwRanked, CHATBOT_CONFIG.keywordThresholds) });
  }

  console.log(`Embed per query (ms): p50 ${pct(embedMs, 0.5)}, p95 ${pct(embedMs, 0.95)}, max ${pct(embedMs, 1)}`);
  console.log(`Rank per query (ms):  p50 ${pct(rankMs, 0.5)}, p95 ${pct(rankMs, 0.95)}`);
  console.log(`Process RSS: ${mb(process.memoryUsage().rss)} MB`);
  console.log(`Holdout (${cases.length} cases)`);
  console.log(`  semantic: ${score(semantic)}`);
  console.log(`  keyword:  ${score(keyword)}`);
  const misses = semantic.map((r, i) => ({ ...r, query: cases[i].query })).filter((r) =>
    r.expect === 'reject' ? r.decision.kind === 'answer' : !(r.decision.kind === 'answer' && r.decision.entryId === r.expect));
  console.log('Semantic misses:');
  misses.forEach((m) => console.log(`  "${m.query}" expected ${m.expect}, got ${JSON.stringify(m.decision)}`));
};

main();
