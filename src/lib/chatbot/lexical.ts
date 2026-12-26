import { normalizeQuery } from './normalize';
import { keywordBonus } from './keywords';
import type { KnowledgeEntry, RankedEntry } from './types';

// Common words that carry no topic. "kofi" and "he" are left out too,
// because they appear in almost every question.
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'of', 'to', 'in', 'on', 'for', 'and', 'or',
  'with', 'does', 'do', 'did', 'what', 'who', 'where', 'when', 'how', 'he', 'his', 'him',
  'kofi', 'you', 'your', 'me', 'my', 'about', 'tell', 'can', 'i', 'it', 'its', 'that',
  'this', 'be', 'has', 'have', 'had', 'there', 'any', 'some',
]);

// A text made only of stop words ("Who is Kofi?") keeps its words, so it can still match.
const tokens = (text: string): Set<string> => {
  const words = normalizeQuery(text).split(' ').filter((word) => word.length > 0);
  const topical = words.filter((word) => !STOP_WORDS.has(word));
  return new Set(topical.length > 0 ? topical : words);
};

// Dice similarity of two word sets, from 0 (nothing shared) to 1 (identical).
const dice = (a: Set<string>, b: Set<string>): number => {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  a.forEach((word) => {
    if (b.has(word)) shared += 1;
  });
  return (2 * shared) / (a.size + b.size);
};

// Keyword-only ranking, used when the semantic model cannot load.
// Scores each entry by its best sample question, plus the keyword bonus.
export const keywordRank = (
  normalized: string,
  entries: Map<string, KnowledgeEntry>,
  bonus: number,
  topK: number,
): RankedEntry[] => {
  const queryTokens = tokens(normalized);
  const ranked: RankedEntry[] = [];

  entries.forEach((entry) => {
    let best = { score: 0, matchedQuestion: entry.questions[0] ?? '' };
    for (const question of entry.questions) {
      const score = dice(queryTokens, tokens(question));
      if (score > best.score) best = { score, matchedQuestion: question };
    }
    const score = Math.min(1, best.score + keywordBonus(normalized, entry, bonus));
    ranked.push({ entryId: entry.id, score, matchedQuestion: best.matchedQuestion });
  });

  return ranked.sort((a, b) => b.score - a.score).slice(0, topK);
};
