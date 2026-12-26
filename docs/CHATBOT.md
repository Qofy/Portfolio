# Chat with Kofi

The "Chat with Kofi" assistant answers questions about Kofi's background, skills, education, experience, and projects. It runs entirely in the visitor's browser. There is no backend, no API key, and no paid AI service.

Last updated: 2026-12-26.

## How it works

1. The visitor's question is normalized (lowercase, Unicode-normalized, punctuation removed).
2. Safety rules run first, before any retrieval. Prompt-injection attempts, sensitive questions, and off-topic questions are refused with a fixed message and never reach the model. Sensitive questions are matched by a fixed list of keywords and phrases in `intent.ts`. The list covers salary, pay, compensation, money and net worth, home address, phone and telephone numbers, bank account details, passwords, relationships, weddings, date of birth, birthplace ("born"), age, family, religion, ethnicity, health, politics, and favourite food or colour. Off-topic questions are matched the same way and cover weather, politics in the news, world events, how-to coding requests, and company CEOs. This is a keyword list, not an understanding of intent. Questions phrased in ways the list doesn't match can still get through, as the limits section describes.
3. The question is turned into a 384-dimension vector by a sentence-embedding model, then compared with pre-computed vectors for every sample question in the knowledge base (cosine similarity).
4. The best match per knowledge entry is scored. A keyword bonus applies to questions that refer to Kofi directly.
5. A decision is made: **answer** with the entry's text, **clarify** when two entries tie, or **refuse** when nothing matches well enough.

If the embedding model cannot load (blocked files, missing WebAssembly), the assistant switches to **keyword matching**. It uses word overlap with the same knowledge base and its own thresholds. If a question contains only common words such as "Who is Kofi?", the words are kept so the question can still match. The worker reports the mode, but the chat doesn't display it. The status line appears while the assistant is loading and if it fails to start.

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
| `scripts/chatbot-eval/cases.json` | Labeled questions used for tuning and regression checks (81 cases). |
| `scripts/chatbot-eval/regression.json` | Safety regression cases written after each fix. |
| `scripts/chatbot-eval/holdout.json`, `holdout2.json` | Holdout question sets for the benchmark. Both were used to design fixes, so they are no longer clean. |
| `scripts/bench-chatbot.ts` | Benchmark: accuracy on a holdout file, plus model load time, embedding and ranking time, and memory in Node. |

## Updating the knowledge base

1. Edit `src/data/chatbot/knowledge.json`. Each entry needs an `id`, a `title`, an `answer`, a `category`, at least three `questions`, and a non-empty `keywords` list. Question text must be unique across entries. The validator checks all of this. Keep each entry small and factual.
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

Regression set (`scripts/chatbot-eval/regression.json`, 19 cases for the safety fixes above): semantic 19 / 19, keyword 19 / 19, zero false accepts. These cases were written after the failures they cover, so they check for regressions, not for new behavior.

These sets are small. Treat the numbers as a regression check, not a measure of general accuracy. The benchmark counts a clarification prompt on a question that should be refused as a correct rejection, so these scores do not separate refusals from clarifications. The regression cases were checked separately to confirm they receive actual refusals.

Holdout sets, run with `npx tsx scripts/bench-chatbot.ts [file]`:

| Set | Mode | Correct | False accepts | Status |
| --- | --- | --- | --- | --- |
| `holdout.json` (60) | Semantic | 53 → 55 / 60 | 2 → 0 | Used to find the fix, so no longer clean |
| `holdout2.json` (42) | Semantic | 36 → 37 / 42 | 1 → 0 | Used to find the "money" rule, so no longer clean |
| `holdout2.json` (42) | Keyword | 32 / 42 | 0 | Same set |

The false accepts were personal questions ("date of birth", "family", "how much money") answered from the About Kofi or Projects entries. They were fixed by adding refusal rules in `src/lib/chatbot/intent.ts`. The original 81-case tuning set is unchanged (77/81 semantic, 79/81 keyword, zero false accepts), and the conversation check still passes 13/13.

Since both holdout sets were used to design the fixes, the numbers above can't show that the fixes generalize. To check that, write a new holdout set and run it once without changing any rules.

Remaining semantic misses on `holdout2.json` are wrong answers or clarify prompts, not false accepts: "What does he specialise in?", "What qualifications does he hold?", "Where was he a software intern?", "Tell me about his portfolio project", and "What tools does he use day to day?".

Runtime measured in Node (browser timings will differ, and results vary between runs): model load 0.2–0.4 s; embedding p50 2–3 ms, p95 3–32 ms per query; ranking p50 about 0.5 ms; process RSS 170–325 MB. Re-run `scripts/bench-chatbot.ts` for current numbers.

## Model and runtime

- **Model:** `Xenova/all-MiniLM-L6-v2`, 384 dimensions, quantized to 8 bits (about 23 MB). It is served from `public/models/` so the site never fetches it from a third-party host.
- **Runtime:** ONNX Runtime Web, standard WebAssembly build. The two files `public/ort/ort-wasm-simd-threaded.mjs` and `public/ort/ort-wasm-simd-threaded.wasm` (about 14 MB) are named exactly in `config.ts` (`runtimeFiles`). A folder path would make the library request the `.asyncify` build, which is not copied there.
- **Libraries:** `@huggingface/transformers` for loading and running the model.
- **Licenses:** check the model card and the license of each library before redistributing the files.

### Browser caching

Transformers.js uses Cache Storage for the model and runtime when available. Normal HTTP caching also applies. If storage is full or unavailable, the assistant can still use the downloaded files in memory. A later visit may download them again. When replacing model or runtime files, give them new URLs and update `config.ts`. Cache Storage can retain old responses, and `vercel.json` marks these paths immutable for a year.

The chat displays a loading message without a percentage. With the library's `progress_callback` enabled, a compressed model response without `Content-Length` triggered a second GET to estimate the size before the first finished. Overlapping GETs reproduced `ERR_CACHE_WRITE_FAILURE` in Chrome. The embedder reports the loading phase directly, so the model needs only one GET on a cold start.

## Deployment

Nothing special is needed beyond a normal build. The model and runtime are static files copied into `dist/` by Vite. Deploy the build as usual. Confirm after deploying that these return 200: `/models/Xenova/all-MiniLM-L6-v2/onnx/model_quantized.onnx`, `/ort/ort-wasm-simd-threaded.mjs`, and `/ort/ort-wasm-simd-threaded.wasm` (served as `application/wasm`). Also check in the browser's Network tab that no `.asyncify` file is requested and that the console has no "Semantic model unavailable" warning. That warning means the chat has fallen back to keyword matching.

To check caching, start with empty site storage and leave the browser cache enabled. Open the chat and check for one model GET. Reload and reopen the chat. A Cache Storage hit can skip the request entirely. An HTTP 304 also reuses the saved body. Inspect the worker's `ready` message for `mode: 'semantic'` to distinguish semantic search from keyword fallback.

### Local browser verification

Playwright ran against the production build served by Vite preview. All three engines entered semantic mode on first open and after reload. The live deployment was not tested.

| Browser | Reload result |
| --- | --- |
| Chromium and Firefox, desktop | Cache Storage held all 22,972,370 model bytes. No model or runtime requests on reload. |
| WebKit, 390 × 844 | A persistent profile revalidated the model and runtime with HTTP 304. A temporary profile fetched them again. |

Chromium clarified “Where is he located?”, refused “What is Kofi's DOB?” and retained NutriScan as the topic for “What is it built with?”. Simulated Cache Storage quota errors left semantic replies working. Blocking the model download in a fresh session triggered keyword matching and the chat still answered “Who is Kofi?”.

## Known limits

- **Small knowledge base:** answers come only from `knowledge.json`. Most questions the knowledge base doesn't cover are refused, but some get a clarification prompt instead (see below).
- **Answers duplicate the site text:** the About, Hero, Skills, Experience and Social answers in `knowledge.json` are written by hand. When the site text changes, update these answers too. Question lists and keywords feed the search, so changing questions also needs `npm run generate:embeddings`.
- **Experience figures are not checked by code:** the answers repeat the employers, dates and technologies from the site. Confirm them against your CV when they change.
- **Follow-ups are word-based:** short follow-up questions are linked to the previous topic using a list of cue words. Unusual phrasing may not be linked.
- **Close ties ask for clarification:** when two entries score almost the same, the assistant asks the visitor to be more specific. This can also happen for questions about Kofi that the knowledge base doesn't cover, when the wording shares words with an existing topic. Such a question gets a clarification prompt rather than an answer, but it isn't refused outright.
- **Safety coverage is measured, not proven:** the evaluated datasets record zero false accepts, but they are small, and incorrect answers still occur (the misses are listed above). Questions outside the keyword lists can still be answered or clarified. Re-run the datasets after each rule change, and add any new failure to `regression.json`.
- **First visit is a large download:** about 38 MB (model plus runtime) on first use. On slow connections the chat shows a loading message and waits for the model. If the model fails to load, it falls back to keyword matching. There is no time limit, so a very slow connection can keep the chat on the loading status for a long time. This has not been tested on a throttled connection.
- **Unsupported browsers:** without Web Workers, the chat shows that the assistant cannot run here. Without WebAssembly, it uses keyword matching.
- **Not a general-purpose AI:** it does not browse the web or remember visitors. It is designed to answer only from the knowledge base, and most out-of-scope questions are refused. Some are not, as the limits above describe.
