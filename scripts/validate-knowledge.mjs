import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const path = resolve(here, '../src/data/chatbot/knowledge.json');
const { entries } = JSON.parse(readFileSync(path, 'utf8'));

const errors = [];
const ids = new Set();
const questionOwners = new Map();

const requiredText = ['id', 'category', 'title', 'answer'];

for (const entry of entries) {
  for (const field of requiredText) {
    if (typeof entry[field] !== 'string' || !entry[field].trim()) {
      errors.push(`${entry.id ?? '?'}: missing or empty "${field}"`);
    }
  }
  if (ids.has(entry.id)) errors.push(`duplicate id "${entry.id}"`);
  ids.add(entry.id);

  if (!Array.isArray(entry.questions) || entry.questions.length < 3) {
    errors.push(`${entry.id}: needs at least 3 questions`);
  }
  if (!Array.isArray(entry.keywords) || entry.keywords.length === 0) {
    errors.push(`${entry.id}: needs keywords`);
  }

  for (const question of entry.questions ?? []) {
    const key = question.trim().toLowerCase();
    if (questionOwners.has(key)) {
      errors.push(`question "${question}" appears in ${questionOwners.get(key)} and ${entry.id}`);
    }
    questionOwners.set(key, entry.id);
  }
}

for (const entry of entries) {
  for (const related of entry.relatedEntries ?? []) {
    if (!ids.has(related)) errors.push(`${entry.id}: unknown relatedEntry "${related}"`);
  }
}

if (errors.length > 0) {
  console.error(`Knowledge base has ${errors.length} problem(s):`);
  errors.forEach((message) => console.error(`  - ${message}`));
  process.exit(1);
}

console.log(`OK: ${entries.length} entries, ${questionOwners.size} questions.`);
