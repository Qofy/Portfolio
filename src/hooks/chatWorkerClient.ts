import type { ConversationState } from '../lib/chatbot/conversation';

export interface AnswerMessage {
  id: number;
  text: string;
  state: ConversationState;
}

// 'semantic' uses the embedding model; 'keyword' is the fallback when it cannot load.
export type ChatMode = 'semantic' | 'keyword';

export interface WorkerHandlers {
  onStatus: (status: string) => void;
  onReady: (mode: ChatMode) => void;
  onAnswer: (answer: AnswerMessage) => void;
  onError: (message: string) => void;
}

export const ERROR_TEXT = 'Sorry, something went wrong. Please try again.';
export const START_ERROR = 'The assistant could not start on this device.';

// Shown only for real loader steps reported by the model loader. No fake percentages.
export const loaderStepText = (status: string): string => {
  if (status === 'done') return 'Preparing knowledge base...';
  if (status === 'initiate' || status === 'download' || status === 'progress') return 'Loading language model...';
  return 'Loading...';
};

// Starts the chatbot worker, sends it the init message, and routes its replies to the handlers.
export const startChatWorker = (handlers: WorkerHandlers): Worker => {
  const worker = new Worker(new URL('../workers/chatbot.worker.ts', import.meta.url), { type: 'module' });

  worker.onmessage = (event: MessageEvent) => {
    const data = event.data;
    if (data.type === 'status') handlers.onStatus(data.status);
    if (data.type === 'ready') handlers.onReady(data.mode);
    if (data.type === 'answer') handlers.onAnswer({ id: data.id, text: data.text, state: data.state });
    if (data.type === 'error') handlers.onError(data.message);
  };
  worker.onerror = () => handlers.onError('The worker failed to start.');
  worker.postMessage({ type: 'init' });
  return worker;
};
