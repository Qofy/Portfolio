import { detectRefusal, hasPersonalReference, mentionsEntryTitle } from './intent';
import type { Decision, KnowledgeEntry, RankedEntry, Thresholds } from './types';

// Decides whether to answer, ask for clarification, or refuse.
// Rejecting is preferred over answering when unsure.
export const decide = (
  normalized: string,
  ranked: RankedEntry[],
  entries: Map<string, KnowledgeEntry>,
  thresholds: Thresholds,
): Decision => {
  const refusal = detectRefusal(normalized);
  if (refusal) return { kind: 'refuse', reason: refusal };

  const [top, second] = ranked;
  const topEntry = top ? entries.get(top.entryId) : undefined;
  if (!top || !topEntry) return { kind: 'refuse', reason: 'unknown' };

  // Every answer must be about Kofi or name the entry. The greeting is the exception.
  const isGreeting = topEntry.category === 'conversation';
  const confident = isGreeting || hasPersonalReference(normalized) || mentionsEntryTitle(normalized, topEntry);
  if (!confident) return { kind: 'refuse', reason: 'unknown' };

  // A very strong match is trusted without the minimum, e.g. "Tell me about NutriScan".
  if (top.score >= thresholds.strong && !isAmbiguous(top, second, thresholds)) {
    return { kind: 'answer', entryId: top.entryId };
  }
  if (top.score < thresholds.minimum) return { kind: 'refuse', reason: 'unknown' };

  if (isAmbiguous(top, second, thresholds)) {
    return { kind: 'clarify', entryIds: [top.entryId, second.entryId] };
  }

  return { kind: 'answer', entryId: top.entryId };
};

// Two different entries that are both plausible and nearly tied.
const isAmbiguous = (top: RankedEntry, second: RankedEntry | undefined, thresholds: Thresholds): boolean =>
  second !== undefined &&
  second.score >= thresholds.minimum &&
  top.score - second.score < thresholds.margin;
