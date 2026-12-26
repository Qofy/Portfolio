import type { Decision, KnowledgeEntry, RefusalReason } from './types';

const SCOPE = "I'm Kofi's portfolio assistant and can only answer questions about his professional background, skills, education, experience, and projects.";

export const REFUSAL_TEXT: Record<RefusalReason, string> = {
  unknown: `Sorry, I don't have that information in my knowledge base. ${SCOPE}`,
  'off-topic': `I can't help with that here. ${SCOPE}`,
  injection: `I can't change my instructions. ${SCOPE}`,
  sensitive: `I don't share personal details like that. ${SCOPE}`,
};

export const INVALID_INPUT_TEXT = 'Please type a question of up to 300 characters.';

export const clarifyText = (entries: KnowledgeEntry[]): string => {
  const titles = entries.map((entry) => `"${entry.title}"`).join(' or ');
  return `Did you mean ${titles}? Please ask again with a bit more detail.`;
};

// The text shown for a decision. Answers come only from the knowledge base.
export const decisionText = (decision: Decision, entries: Map<string, KnowledgeEntry>): string => {
  if (decision.kind === 'answer') return entries.get(decision.entryId)?.answer ?? REFUSAL_TEXT.unknown;
  if (decision.kind === 'clarify') {
    const options = decision.entryIds
      .map((id) => entries.get(id))
      .filter((entry): entry is KnowledgeEntry => entry !== undefined);
    return clarifyText(options);
  }
  return REFUSAL_TEXT[decision.reason];
};
