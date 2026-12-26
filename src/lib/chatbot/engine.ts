import { cosineSimilarity } from './similarity';
import { CHATBOT_CONFIG } from './config';
import type { EmbeddingIndex, RankedEntry } from './types';

// Scores each knowledge entry by its best-matching sample question and
// returns the top entries. Pure function: no model or DOM access.
export const rankEntries = (
  query: number[],
  index: EmbeddingIndex,
  topK: number = CHATBOT_CONFIG.topK,
): RankedEntry[] => {
  const best = new Map<string, RankedEntry>();

  for (const item of index.items) {
    const score = cosineSimilarity(query, item.vector);
    const current = best.get(item.entryId);
    if (!current || score > current.score) {
      best.set(item.entryId, { entryId: item.entryId, score, matchedQuestion: item.text });
    }
  }

  return [...best.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
};
