import { env, pipeline } from '@huggingface/transformers';
import { CHATBOT_CONFIG } from './config';

export type Embed = (text: string) => Promise<number[]>;

// Loads the sentence model from modelRoot (no remote downloads) and returns
// an embed function. Mean pooling and L2 normalization match how the
// knowledge embeddings were generated, so the two are directly comparable.
export const createEmbedder = async (
  modelRoot: string = CHATBOT_CONFIG.modelRoot,
  onStatus?: (status: string) => void,
): Promise<Embed> => {
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = modelRoot;
  // Node scripts use the filesystem and native ONNX runtime.
  if (!env.useFS) {
    // Transformers.js keeps downloaded files in Cache Storage when available.
    env.useBrowserCache = typeof caches !== 'undefined';
    // Use the standard ONNX runtime (about 14 MB) from public/ort, not the default
    // asyncify build (about 27 MB) that the library would otherwise request.
    if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = CHATBOT_CONFIG.runtimeFiles;
  }

  // With a progress_callback, Transformers.js issues a second GET to estimate
  // size when compressed responses omit Content-Length. Overlapping model
  // requests can fail in Chromium's HTTP cache. Report the loading phase only.
  onStatus?.('initiate');
  const extractor = await pipeline('feature-extraction', CHATBOT_CONFIG.modelId, {
    dtype: CHATBOT_CONFIG.dtype,
  });

  return async (text: string) => {
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data as Float32Array);
  };
};
