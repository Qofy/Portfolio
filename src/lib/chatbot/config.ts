// Model and search settings for the portfolio assistant.
// The model files live in public/models/ and are served from the site root.
export const CHATBOT_CONFIG = {
  modelId: 'Xenova/all-MiniLM-L6-v2',
  dtype: 'q8',
  modelRoot: '/models/',
  // Exact runtime files in public/ort/. A folder string makes the library request
  // the asyncify build, which is not copied there, so both files are named here.
  runtimeFiles: {
    mjs: '/ort/ort-wasm-simd-threaded.mjs',
    wasm: '/ort/ort-wasm-simd-threaded.wasm',
  },
  dimension: 384,
  topK: 3,
  maxQueryLength: 300,
  // Chosen by scripts/tune-thresholds.ts: zero false accepts on tuning and held-out cases.
  thresholds: { strong: 0.7, minimum: 0.4, margin: 0.05 },
  // Used when the semantic model cannot load. Chosen by `tune-thresholds.ts --keyword`.
  keywordThresholds: { strong: 0.6, minimum: 0.6, margin: 0.02 },
  keywordBonus: 0.1,
  // Minimum time the typing dots stay visible before an answer appears.
  replyDelayMs: 5500,
} as const;
