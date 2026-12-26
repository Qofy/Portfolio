// Precomputes one embedding per knowledge-base question.
// Run with: npm run generate:embeddings
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmbedder } from '../src/lib/chatbot/embedder';
import { CHATBOT_CONFIG } from '../src/lib/chatbot/config';
import type { EmbeddingIndex, IndexedQuestion, KnowledgeBase } from '../src/lib/chatbot/types';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const knowledgePath = resolve(root, 'src/data/chatbot/knowledge.json');
const outputPath = resolve(root, 'src/data/chatbot/embeddings.json');
const modelRoot = resolve(root, 'public/models') + '/';

// Round to 6 decimals to keep the JSON file small without losing ranking accuracy.
const round = (vector: number[]): number[] => vector.map((value) => Number(value.toFixed(6)));

const buildIndex = async (knowledge: KnowledgeBase): Promise<EmbeddingIndex> => {
  const embed = await createEmbedder(modelRoot);
  const items: IndexedQuestion[] = [];

  for (const entry of knowledge.entries) {
    for (const question of entry.questions) {
      items.push({ entryId: entry.id, text: question, vector: round(await embed(question)) });
    }
  }

  return { model: CHATBOT_CONFIG.modelId, dimension: CHATBOT_CONFIG.dimension, items };
};

const main = async () => {
  const knowledge = JSON.parse(readFileSync(knowledgePath, 'utf8')) as KnowledgeBase;
  const index = await buildIndex(knowledge);
  writeFileSync(outputPath, JSON.stringify(index));
  console.log(`Wrote ${index.items.length} question embeddings to ${outputPath}`);
};

main().catch((error) => {
  console.error('Embedding generation failed:', error);
  process.exit(1);
});
