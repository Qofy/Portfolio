/// <reference lib="webworker" />
import { createEmbedder, type Embed } from '../lib/chatbot/embedder';
import { answerTurn, type ConversationState } from '../lib/chatbot/conversation';
import { CHATBOT_CONFIG } from '../lib/chatbot/config';
import type { EmbeddingIndex, KnowledgeBase, KnowledgeEntry } from '../lib/chatbot/types';
import embeddingIndex from '../data/chatbot/embeddings.json';
import knowledgeBase from '../data/chatbot/knowledge.json';

type WorkerRequest =
  | { type: 'init' }
  | { type: 'ask'; id: number; query: string; state: ConversationState };

const index = embeddingIndex as EmbeddingIndex;
const entries = new Map<string, KnowledgeEntry>(
  (knowledgeBase as KnowledgeBase).entries.map((entry) => [entry.id, entry]),
);
let embedPromise: Promise<Embed | null> | null = null;

// Resolves to null when the semantic model cannot run here, so keyword matching takes over.
const loadEmbedder = (): Promise<Embed | null> => {
  if (typeof WebAssembly === 'undefined') return Promise.resolve(null);
  return createEmbedder(CHATBOT_CONFIG.modelRoot, (status) => {
    self.postMessage({ type: 'status', status });
  }).catch((error) => {
    console.warn('Semantic model unavailable, using keyword matching.', error);
    return null;
  });
};

// Load the model once; later calls reuse the same promise.
const getEmbedder = (): Promise<Embed | null> => {
  embedPromise ??= loadEmbedder();
  return embedPromise;
};

const ask = async (id: number, query: string, state: ConversationState) => {
  const embed = await getEmbedder();
  const result = await answerTurn(query, state, {
    embed,
    index,
    entries,
    thresholds: embed ? CHATBOT_CONFIG.thresholds : CHATBOT_CONFIG.keywordThresholds,
    maxQueryLength: CHATBOT_CONFIG.maxQueryLength,
  });
  self.postMessage({ type: 'answer', id, text: result.text, state: result.state });
};

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  try {
    if (event.data.type === 'init') {
      const embed = await getEmbedder();
      self.postMessage({ type: 'ready', mode: embed ? 'semantic' : 'keyword' });
      return;
    }
    await ask(event.data.id, event.data.query, event.data.state);
  } catch (error) {
    self.postMessage({ type: 'error', message: String(error) });
  }
};
