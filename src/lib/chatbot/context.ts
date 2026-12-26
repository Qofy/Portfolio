import { normalizeQuery } from './normalize';
import { mentionsEntryTitle } from './intent';
import type { KnowledgeEntry } from './types';

// Words that point back to the previous topic, e.g. "what technologies were used?"
const FOLLOW_UP_CUES = /\b(it|its|that|this|those|they|them|their|there|also|too|else|more|used|built|made|deployed|hosted|stack|technologies|tech|tools|timeline|outcome|role|launched|live)\b|\bwhat about\b|\bhow about\b|\band\b/;
const MAX_FOLLOW_UP_WORDS = 8;

export interface ContextualQuery {
  embedText: string;
  normalized: string;
}

const isShortFollowUp = (normalized: string): boolean =>
  normalized.split(' ').length <= MAX_FOLLOW_UP_WORDS && FOLLOW_UP_CUES.test(normalized);

const namesAnyEntry = (normalized: string, entries: Map<string, KnowledgeEntry>): boolean =>
  [...entries.values()].some((entry) => mentionsEntryTitle(normalized, entry));

// Adds the previous topic to a short follow-up question. The result is used for
// ranking only. Refusal rules still see the visitor's own words, and the added
// text never bypasses them, because it is appended to the original query.
export const withContext = (
  raw: string,
  lastEntry: KnowledgeEntry | undefined,
  entries: Map<string, KnowledgeEntry>,
): ContextualQuery => {
  const normalized = normalizeQuery(raw);
  // A question that names Kofi or another entry already has its own subject.
  const hasOwnSubject = /\bkofi\b/.test(normalized) || namesAnyEntry(normalized, entries);
  const useTopic = lastEntry && isShortFollowUp(normalized) && !hasOwnSubject;
  if (!useTopic) return { embedText: raw.trim(), normalized };

  const topic = lastEntry.title;
  return {
    embedText: `${raw.trim()} about ${topic}`,
    normalized: `${normalized} about his ${normalizeQuery(topic)}`,
  };
};
