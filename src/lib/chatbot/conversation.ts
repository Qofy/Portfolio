import type { Embed } from './embedder';
import { withContext } from './context';
import { rankQuery } from './pipeline';
import { keywordRank } from './lexical';
import { CHATBOT_CONFIG } from './config';
import { decide } from './validator';
import { detectRefusal } from './intent';
import { decisionText, INVALID_INPUT_TEXT } from './responses';
import { isValidLength } from './normalize';
import type { Decision, EmbeddingIndex, KnowledgeEntry, Thresholds } from './types';

const MAX_TURNS = 40;

export interface Turn {
  role: 'user' | 'assistant';
  text: string;
  entryId?: string;
}

// Session state. It lives in memory on the page and is not stored by default.
export interface ConversationState {
  turns: Turn[];
  lastEntryId?: string;
}

export const emptyConversation = (): ConversationState => ({ turns: [] });

const recordTurn = (state: ConversationState, query: string, reply: string, entryId?: string): ConversationState => {
  const userTurn: Turn = { role: 'user', text: query };
  const assistantTurn: Turn = { role: 'assistant', text: reply, entryId };
  return {
    ...state,
    turns: [...state.turns, userTurn, assistantTurn].slice(-MAX_TURNS),
    // Only a real answer changes the topic. Clarifications and refusals keep it.
    lastEntryId: entryId ?? state.lastEntryId,
  };
};

export interface TurnDeps {
  // null when the semantic model is unavailable; keyword ranking is used instead.
  embed: Embed | null;
  index: EmbeddingIndex;
  entries: Map<string, KnowledgeEntry>;
  thresholds: Thresholds;
  maxQueryLength: number;
}

export interface TurnResult {
  text: string;
  decision: Decision | null;
  state: ConversationState;
}

// Runs one visitor message through context, retrieval, and the rules.
export const answerTurn = async (raw: string, state: ConversationState, deps: TurnDeps): Promise<TurnResult> => {
  if (!isValidLength(raw, deps.maxQueryLength)) {
    return { text: INVALID_INPUT_TEXT, decision: null, state: recordTurn(state, raw, INVALID_INPUT_TEXT) };
  }

  const lastEntry = state.lastEntryId ? deps.entries.get(state.lastEntryId) : undefined;
  const { embedText, normalized } = withContext(raw, lastEntry, deps.entries);
  // Safety rules run before any retrieval, so refused questions never reach the model.
  const ranked = detectRefusal(normalized)
    ? []
    : deps.embed
      ? rankQuery(await deps.embed(embedText), normalized, deps.index, deps.entries)
      : keywordRank(normalized, deps.entries, CHATBOT_CONFIG.keywordBonus, CHATBOT_CONFIG.topK);
  const decision = decide(normalized, ranked, deps.entries, deps.thresholds);
  const text = decisionText(decision, deps.entries);
  const entryId = decision.kind === 'answer' ? decision.entryId : undefined;

  return { text, decision, state: recordTurn(state, raw, text, entryId) };
};
