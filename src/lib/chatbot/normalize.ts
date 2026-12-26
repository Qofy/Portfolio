// Cleans visitor input before rule checks. Treats it as untrusted text:
// it is only compared against patterns, never executed or rendered as HTML.
export const normalizeQuery = (raw: string): string =>
  raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const isValidLength = (raw: string, maxLength: number): boolean => {
  const trimmed = raw.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength;
};
