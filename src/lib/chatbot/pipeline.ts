import { CHATBOT_CONFIG } from './config';
import { rankEntries } from './engine';
import { boostRanking } from './keywords';
import type { EmbeddingIndex, KnowledgeEntry, RankedEntry } from './types';

// Full ranking step: semantic similarity, then keyword bonus, then top-K.
// Takes the normalized query for the rules and the query vector for similarity.
export const rankQuery = (
  vector: number[],
  normalized: string,
  index: EmbeddingIndex,
  entries: Map<string, KnowledgeEntry>,
): RankedEntry[] => {
  const all = rankEntries(vector, index, Number.POSITIVE_INFINITY);
  return boostRanking(all, normalized, entries, CHATBOT_CONFIG.keywordBonus).slice(0, CHATBOT_CONFIG.topK);
};
