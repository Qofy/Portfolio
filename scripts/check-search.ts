// Prints the top matches for sample queries, to sanity-check the search.
// Run with: npx tsx scripts/check-search.ts
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmbedder } from '../src/lib/chatbot/embedder';
import { rankEntries } from '../src/lib/chatbot/engine';
import type { EmbeddingIndex } from '../src/lib/chatbot/types';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(readFileSync(resolve(root, 'src/data/chatbot/embeddings.json'), 'utf8')) as EmbeddingIndex;
const modelRoot = resolve(root, 'public/models') + '/';

const queries = [
  "What are Kofi's skills?",
  'what technologies does he work with',
  'Which programming langs does he know?',
  'wat projects has he bild',
  'Tell me about NutriScan',
  'Where did he do his internship?',
  'Who is the president of Ghana?',
  'Teach me how to build a React application.',
];

const main = async () => {
  const embed = await createEmbedder(modelRoot);
  for (const query of queries) {
    const top = rankEntries(await embed(query), index, 2);
    const summary = top.map((r) => `${r.entryId} (${r.score.toFixed(3)} via "${r.matchedQuestion}")`).join(' | ');
    console.log(`Q: ${query}\n   ${summary}`);
  }
};

main();
