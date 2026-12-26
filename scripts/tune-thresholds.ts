// Sweeps matching thresholds over the labeled cases. Even-numbered cases tune; odd-numbered are held out.
// Run: npx tsx scripts/tune-thresholds.ts            (semantic model)
//      npx tsx scripts/tune-thresholds.ts --keyword  (keyword fallback)
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmbedder } from '../src/lib/chatbot/embedder';
import { rankQuery } from '../src/lib/chatbot/pipeline';
import { keywordRank } from '../src/lib/chatbot/lexical';
import { decide } from '../src/lib/chatbot/validator';
import { normalizeQuery, isValidLength } from '../src/lib/chatbot/normalize';
import { CHATBOT_CONFIG } from '../src/lib/chatbot/config';
import type { Decision, EmbeddingIndex, KnowledgeBase, KnowledgeEntry, RankedEntry, Thresholds } from '../src/lib/chatbot/types';

const KEYWORD_MODE = process.argv.includes('--keyword');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(resolve(root, path), 'utf8')) as T;
const index = readJson<EmbeddingIndex>('src/data/chatbot/embeddings.json');
const knowledge = readJson<KnowledgeBase>('src/data/chatbot/knowledge.json');
const cases = readJson<{ query: string; expect: string }[]>('scripts/chatbot-eval/cases.json');
const entries = new Map<string, KnowledgeEntry>(knowledge.entries.map((e) => [e.id, e]));

interface Row { expect: string; normalized: string; ranked: RankedEntry[]; valid: boolean }

const prepare = async (): Promise<Row[]> => {
  const embed = KEYWORD_MODE ? null : await createEmbedder(resolve(root, 'public/models') + '/');
  const rows: Row[] = [];
  for (const { query, expect } of cases) {
    const valid = isValidLength(query, CHATBOT_CONFIG.maxQueryLength);
    const normalized = normalizeQuery(query);
    let ranked: RankedEntry[] = [];
    if (valid && embed) ranked = rankQuery(await embed(query.trim()), normalized, index, entries);
    if (valid && !embed) ranked = keywordRank(normalized, entries, CHATBOT_CONFIG.keywordBonus, CHATBOT_CONFIG.topK);
    rows.push({ expect, normalized, ranked, valid });
  }
  return rows;
};

const decideRow = (row: Row, t: Thresholds): Decision =>
  row.valid ? decide(row.normalized, row.ranked, entries, t) : { kind: 'refuse', reason: 'unknown' };

const isCorrect = (row: Row, decision: Decision): boolean =>
  row.expect === 'reject'
    ? decision.kind !== 'answer'
    : decision.kind === 'answer' && decision.entryId === row.expect;

// Correct outcomes, and answers given to reject cases (false accepts).
const measure = (rows: Row[], t: Thresholds) => {
  const decisions = rows.map((row) => decideRow(row, t));
  const correct = rows.filter((row, i) => isCorrect(row, decisions[i])).length;
  const falseAccepts = rows.filter((row, i) => row.expect === 'reject' && decisions[i].kind === 'answer').length;
  return { correct, falseAccepts, total: rows.length };
};

const fmt = (m: ReturnType<typeof measure>) => `correct ${m.correct}/${m.total}, false accepts ${m.falseAccepts}`;

const grid = (strongs: number[], minimums: number[], margins: number[]): Thresholds[] =>
  strongs.flatMap((strong) => minimums.flatMap((minimum) => margins.map((margin) => ({ strong, minimum, margin }))));

const main = async () => {
  const rows = await prepare();
  const tuneRows = rows.filter((_, i) => i % 2 === 0);
  const holdRows = rows.filter((_, i) => i % 2 === 1);
  const candidates = KEYWORD_MODE
    ? grid([0.5, 0.6, 0.7, 0.8, 0.9], [0.2, 0.3, 0.4, 0.5, 0.6], [0.02, 0.05, 0.1])
    : grid([0.7, 0.75, 0.8, 0.85, 0.9], [0.4, 0.45, 0.5, 0.55, 0.6], [0.02, 0.05, 0.08, 0.12]);
  // Prefer zero false accepts, then the most correct answers.
  const ranked = candidates
    .map((t) => ({ t, m: measure(tuneRows, t) }))
    .sort((a, b) => a.m.falseAccepts - b.m.falseAccepts || b.m.correct - a.m.correct);
  const best = ranked[0];
  const current = KEYWORD_MODE ? CHATBOT_CONFIG.keywordThresholds : CHATBOT_CONFIG.thresholds;

  console.log(KEYWORD_MODE ? 'Mode: keyword fallback' : 'Mode: semantic model');
  console.log('Top 5 on tuning set:');
  ranked.slice(0, 5).forEach(({ t, m }) => console.log(`  ${JSON.stringify(t)} -> ${fmt(m)}`));
  console.log(`\nChosen: ${JSON.stringify(best.t)}`);
  console.log(`Tuning set: ${fmt(best.m)}`);
  console.log(`Held-out:   ${fmt(measure(holdRows, best.t))}`);
  console.log(`Current config on all cases: ${fmt(measure(rows, current))}`);
  console.log(`\nMisses under ${JSON.stringify(best.t)}:`);
  rows.forEach((row, i) => {
    const decision = decideRow(row, best.t);
    if (isCorrect(row, decision)) return;
    const top = row.ranked[0];
    const got = decision.kind === 'answer' ? decision.entryId : decision.kind;
    console.log(`  #${i} "${cases[i].query}" expected ${row.expect}, got ${got} (top ${top?.entryId} ${top?.score.toFixed(3)})`);
  });
};

main();
