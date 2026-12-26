import type { KnowledgeEntry } from './types';
import type { ConversationState } from './conversation';

const OPENING_IDS = ['about-kofi', 'skills-overview', 'experience-overview', 'projects-overview', 'contact'];

// Suggests questions related to the current topic, or general openers at the start.
export const suggestedQuestions = (
  state: ConversationState,
  entries: Map<string, KnowledgeEntry>,
  count: number = 3,
): string[] => {
  const current = state.lastEntryId ? entries.get(state.lastEntryId) : undefined;
  // Related topics first, then general openers, without duplicates.
  const ids = [...new Set([...(current?.relatedEntries ?? []), ...OPENING_IDS])];
  const asked = new Set(state.turns.filter((turn) => turn.role === 'user').map((turn) => turn.text.toLowerCase()));

  return ids
    .map((id) => entries.get(id)?.questions[0])
    .filter((question): question is string => question !== undefined && !asked.has(question.toLowerCase()))
    .slice(0, count);
};

// The greeting shown when the chat opens. Comes from the knowledge base.
export const greetingText = (entries: Map<string, KnowledgeEntry>): string =>
  entries.get('greeting')?.answer ?? 'Hi! Ask me about Kofi.';
