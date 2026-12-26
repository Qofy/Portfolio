// Dot product of two equal-length vectors.
export const dot = (a: number[], b: number[]): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
};

// Cosine similarity in [-1, 1]. Not a probability; use it only for ranking.
export const cosineSimilarity = (a: number[], b: number[]): number => {
  const denominator = Math.sqrt(dot(a, a) * dot(b, b));
  return denominator === 0 ? 0 : dot(a, b) / denominator;
};
