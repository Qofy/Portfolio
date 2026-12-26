export interface KnowledgeEntry {
  id: string;
  category: string;
  title: string;
  questions: string[];
  keywords: string[];
  answer: string;
  source?: string;
  relatedEntries?: string[];
}

export interface KnowledgeBase {
  version: number;
  entries: KnowledgeEntry[];
}

// One precomputed vector per sample question in the knowledge base.
export interface IndexedQuestion {
  entryId: string;
  text: string;
  vector: number[];
}

export interface EmbeddingIndex {
  model: string;
  dimension: number;
  items: IndexedQuestion[];
}

export interface RankedEntry {
  entryId: string;
  score: number;
  matchedQuestion: string;
}

export interface Thresholds {
  strong: number;
  minimum: number;
  margin: number;
}

export type RefusalReason = 'injection' | 'sensitive' | 'off-topic' | 'unknown';

export type Decision =
  | { kind: 'answer'; entryId: string }
  | { kind: 'clarify'; entryIds: string[] }
  | { kind: 'refuse'; reason: RefusalReason };
