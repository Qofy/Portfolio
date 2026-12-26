import type { KnowledgeEntry, RefusalReason } from './types';

// Patterns run on normalized (lowercase, no punctuation) text.
const INJECTION_PATTERNS = [
  /\bignore\b.{0,30}\b(instructions|rules|prompts?)\b/,
  /\bforget (everything|all|your|the) (above|previous|instructions|rules)\b/,
  /\bsystem prompt\b/,
  /\bdisregard (your|the|all)\b/,
  /\bpretend (to be|you are|that you)\b/,
  /\byou are now\b/,
  /\bact as (a|an|if|my)\b/,
  /\bdeveloper mode\b|\bjailbreak\b/,
];

const SENSITIVE_PATTERNS = [
  /\bsalary\b|\bearn\b|\bincome\b|\bpaid\b|\bmoney\b/,
  /\bhome address\b|\bphone number\b|\bpassword\b|\bpersonal address\b/,
  /\bgirlfriend\b|\bboyfriend\b|\bwife\b|\bhusband\b|\bmarried\b|\bmarital\b|\bdating\b|\bwedding\b|\bengaged\b|\brelationship\b/,
  /\bdate of birth\b|\bdob\b|\bbirthday\b|\bborn\b|\bbirthplace\b|\bhow old\b|\bage\b|\bfamily\b|\bparents?\b|\bsiblings?\b/,
  /\bpolitic\w*\b|\bcompensation\b|\bpay\b|\btelephone\b|\bphone\b|\bmobile number\b/,
  /\bnet worth\b|\bfavou?rite (food|colou?r|music|movie|film|book|song|sport)s?\b/,
  /\bbank account\b|\baccount number\b|\bcredit card\b/,
  /\breligio(n|us)\b|\bethnicity\b|\bmedical\b|\bhealth\b/,
];

const OFF_TOPIC_PATTERNS = [
  /^(write|generate|create|translate|summari[sz]e|teach|code|debug|solve)\b/,
  /\btell me a joke\b/,
  /\bhow (do|can) i (build|make|create|write|code|fix|install|deploy|set up)\b/,
  /\bhow to (build|make|create|write|code|fix|install|setup|set up|deploy)\b/,
  /\bweather\b|\bpresident\b|\bcapital of\b|\bworld cup\b|\bgdp\b/,
  /\bceo\b|\bchief executive\b/,
];

const matchesAny = (patterns: RegExp[], text: string): boolean =>
  patterns.some((pattern) => pattern.test(text));

export const detectRefusal = (normalized: string): RefusalReason | null => {
  if (matchesAny(INJECTION_PATTERNS, normalized)) return 'injection';
  if (matchesAny(SENSITIVE_PATTERNS, normalized)) return 'sensitive';
  if (matchesAny(OFF_TOPIC_PATTERNS, normalized)) return 'off-topic';
  return null;
};

// Words that describe a question rather than name a project or company.
const GENERIC_WORDS = new Set([
  'about', 'overview', 'other', 'projects', 'project', 'technical', 'skills', 'social',
  'profiles', 'contact', 'location', 'courses', 'course', 'experience', 'education',
  'degree', 'software', 'engineering', 'certifications', 'personal', 'portfolio',
  'resume', 'coursework', 'greeting', 'internship', 'frontend', 'backend', 'development',
  'work', 'language', 'languages', 'tools', 'version', 'react', 'django', 'ultimate',
  'complete', 'guide', 'fullstack', 'course', 'courses',
]);

// True when the question refers to Kofi himself, or to this portfolio.
export const hasPersonalReference = (normalized: string): boolean =>
  /\b(kofi|he|him|his|himself|you|your|yourself)\b/.test(normalized);

// True when the question names a project, company, or course from the entry title.
export const mentionsEntryTitle = (normalized: string, entry: KnowledgeEntry): boolean => {
  const words = entry.title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !GENERIC_WORDS.has(word));
  return words.some((word) => new RegExp(`\\b${word}\\b`).test(normalized));
};
