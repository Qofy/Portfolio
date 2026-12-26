import { normalizeQuery } from './normalize';
import { hasPersonalReference } from './intent';
import type { KnowledgeEntry, RankedEntry } from './types';

// True when the padded normalized query contains the padded keyword as whole words.
const containsKeyword = (normalized: string, keyword: string): boolean => {
  const phrase = normalizeQuery(keyword);
  return phrase.length > 0 && ` ${normalized} `.includes(` ${phrase} `);
};

// A keyword bonus only applies when the question is about Kofi, so generic
// questions such as "What is React?" are never boosted.
export const keywordBonus = (normalized: string, entry: KnowledgeEntry, bonus: number): number => {
  if (!hasPersonalReference(normalized)) return 0;
  return entry.keywords.some((keyword) => containsKeyword(normalized, keyword)) ? bonus : 0;
};

// Adds keyword bonuses to semantic scores and re-sorts the ranking.
export const boostRanking = (
  ranked: RankedEntry[],
  normalized: string,
  entries: Map<string, KnowledgeEntry>,
  bonus: number,
): RankedEntry[] =>
  ranked
    .map((result) => {
      const entry = entries.get(result.entryId);
      const extra = entry ? keywordBonus(normalized, entry, bonus) : 0;
      return { ...result, score: result.score + extra };
    })
    .sort((a, b) => b.score - a.score);
