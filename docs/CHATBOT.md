# Chat with Kofi

The "Chat with Kofi" assistant answers questions about Kofi's background, skills, education, experience, and projects. It runs entirely in the visitor's browser. There is no backend, no API key, and no paid AI service.

## How it works

1. The visitor's question is normalized (lowercase, Unicode-normalized, punctuation removed).
2. Safety checks run first. Prompt-injection attempts, sensitive questions, and off-topic questions are refused with a fixed message.
3. The question is turned into a 384-dimension vector by a sentence-embedding model, then compared with pre-computed vectors for every sample question in the knowledge base (cosine similarity).
4. The best match per knowledge entry is scored. A keyword bonus applies to questions that refer to Kofi directly.
5. A decision is made: **answer** with the entry's text, **clarify** when two entries tie, or **refuse** when nothing matches well enough.

If the embedding model cannot load (slow network, unsupported browser, blocked files), the assistant switches to **keyword matching**. It uses word overlap with the same knowledge base and its own thresholds. The chat header shows which mode is active.

The work runs in a Web Worker (`src/workers/chatbot.worker.ts`), so the page stays responsive. The chat component itself is loaded lazily when the visitor opens it.

## Where things live

| Path | Purpose |
| --- | --- |
| `src/data/chatbot/knowledge.json` | The knowledge base: entries, answers, and sample questions. |
| `src/data/chatbot/embeddings.json` | Pre-computed vectors for every sample question. Generated. |
| `src/lib/chatbot/config.ts` | Model name, paths, topK, thresholds, keyword settings, reply delay. |
| `src/lib/chatbot/embedder.ts` | Loads the model and produces normalized embeddings. |
| `src/lib/chatbot/validator.ts` | The answer / clarify / refuse decision. |
| `src/lib/chatbot/intent.ts` | Injection, sensitive, and off-topic patterns. |
| `src/lib/chatbot/context.ts`, `conversation.ts` | Follow-up handling, such as "What stack did he use?" after a project question. |
| `src/lib/chatbot/lexical.ts` | Keyword fallback ranking. |
| `src/workers/chatbot.worker.ts` | Worker: loads the model, answers questions, reports status. |
| `src/hooks/useChatWorker.ts`, `useChatbot.ts` | React state for the worker and the conversation. |
| `src/components/common/ChatBox.tsx` | The chat UI. |
| `public/models/` | Self-hosted model files (`Xenova/all-MiniLM-L6-v2`, quantized). |
| `public/ort/` | ONNX Runtime WebAssembly files used by the model. |
| `scripts/` | Validation, embedding generation, search checks, and threshold tuning. |
| `scripts/chatbot-eval/cases.json` | Labeled questions used for tuning and regression checks. |

## Updating the knowledge base

1. Edit `src/data/chatbot/knowledge.json`. Each entry needs an `id`, a `title`, an `answer`, a `category`, and a list of `questions`. Keep each file small and factual.
2. Validate the file:
   ```bash
   node scripts/validate-knowledge.mjs
   ```
3. Regenerate the embeddings. This downloads nothing; it uses the model in `public/models/`:
   ```bash
   npm run generate:embeddings
   ```
4. Check the results:
   ```bash
   npx tsx scripts/check-search.ts
   npx tsx scripts/check-conversation.ts
   ```

Do not invent personal details, qualifications, employers, or skills. Use only public information.

## Tuning thresholds

Thresholds decide when an answer is confident enough. They are tuned on the labeled cases in `scripts/chatbot-eval/cases.json`. Even-numbered cases tune the values and odd-numbered cases are held out to check them.

```bash
npx tsx scripts/tune-thresholds.ts            # semantic model
npx tsx scripts/tune-thresholds.ts --keyword  # keyword fallback
```

The script prints the best settings, held-out results, and each miss. The current semantic values are in `CHATBOT_CONFIG.thresholds` and the keyword values are in `CHATBOT_CONFIG.keywordThresholds`. Update them in `config.ts` after a sweep. Prefer zero false accepts (answering a question that should be refused) over more correct answers.

Current results (81 labeled cases, answer and refuse cases together):

| Mode | Correct | False accepts |
| --- | --- | --- |
| Semantic | 77 / 81 | 0 |
| Keyword | 79 / 81 | 0 |

These sets are small. Treat the numbers as a regression check, not a measure of general accuracy.

Holdout sets, run with `npx tsx scripts/bench-chatbot.ts [file]`:

| Set | Mode | Correct | False accepts | Status |
| --- | --- | --- | --- | --- |
| `holdout.json` (60) | Semantic | 53 → 55 / 60 | 2 → 0 | Used to find the fix, so no longer clean |
| `holdout2.json` (42) | Semantic | 36 → 37 / 42 | 1 → 0 | Used to find the "money" rule, so no longer clean |
| `holdout2.json` (42) | Keyword | 32 / 42 | 0 | Same set |

The false accepts were personal questions ("date of birth", "family", "how much money") answered from the About Kofi or Projects entries. They were fixed by adding refusal rules in `src/lib/chatbot/intent.ts`. The original 81-case tuning set is unchanged (77/81 semantic, 79/81 keyword, zero false accepts), and the conversation check still passes 13/13.

Since both holdout sets were used to design the fixes, the numbers above can't show that the fixes generalize. To check that, write a new holdout set and run it once without changing any rules.

Remaining semantic misses on `holdout2.json` are wrong answers or clarify prompts, not false accepts: "What does he specialise in?", "What qualifications does he hold?", "Where was he a software intern?", "Tell me about his portfolio project", and "What tools does he use day to day?".

Runtime measured in Node (browser timings will differ): model load about 0.4 s; embedding p50 3 ms, p95 32 ms per query; ranking p50 0.5 ms; process RSS about 170 MB.

## Model and runtime

- **Model:** `Xenova/all-MiniLM-L6-v2`, 384 dimensions, quantized to 8 bits (about 23 MB). It is served from `public/models/` so the site never fetches it from a third-party host.
- **Runtime:** ONNX Runtime Web with the standard WebAssembly build from `public/ort/` (about 14 MB).
- **Libraries:** `@huggingface/transformers` for loading and running the model.
- **Licenses:** check the model card and the license of each library before redistributing the files.

The browser caches the model after the first download. Files under `/models/*` and `/ort/*` are served with a one-year immutable cache header (see `vercel.json`). If you change the model, **rename the folder** so visitors don't keep the old copy.

## Deployment

Nothing special is needed beyond a normal build. The model and runtime are static files copied into `dist/` by Vite. Deploy the build as usual. Confirm after deploying that `/models/Xenova/all-MiniLM-L6-v2/onnx/model_quantized.onnx` and `/ort/ort-wasm-simd-threaded.wasm` return 200.

## Known limits

- **Small knowledge base:** answers come only from `knowledge.json`. Anything not in it is refused, and the assistant says so.
- **Follow-ups are word-based:** short follow-up questions are linked to the previous topic using a list of cue words. Unusual phrasing may not be linked.
- **Close ties ask for clarification:** when two entries score almost the same, the assistant asks the visitor to be more specific.
- **First visit is a large download:** about 38 MB (model plus runtime) on first use. On slow connections the chat shows loading progress, and if the model fails it falls back to keyword matching. There is no time limit yet.
- **Unsupported browsers:** without Web Workers, the chat shows that the assistant cannot run here. Without WebAssembly, it uses keyword matching.
- **Not a general-purpose AI:** it does not browse the web, remember visitors, or answer questions outside the knowledge base.
