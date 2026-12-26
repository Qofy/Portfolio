import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConversationState } from '../lib/chatbot/conversation';
import { loaderStepText, startChatWorker, START_ERROR, type AnswerMessage, type ChatMode } from './chatWorkerClient';

export type ChatStatus = 'idle' | 'loading' | 'ready' | 'error';

const READY_TEXT: Record<ChatMode, string> = {
  semantic: 'Assistant ready.',
  keyword: 'Assistant ready (keyword matching; semantic model unavailable).',
};

interface WorkerCallbacks {
  onAnswer: (answer: AnswerMessage) => void;
  onAskError: () => void;
}

// Owns the worker: starts it the first time `active` is true, stops it on unmount,
// and ignores replies to questions that were cancelled.
export const useChatWorker = (active: boolean, callbacks: WorkerCallbacks) => {
  const workerRef = useRef<Worker | null>(null);
  const callbacksRef = useRef(callbacks);
  const latestAsk = useRef<number | null>(null);
  const nextAskId = useRef(1);
  const [status, setStatus] = useState<ChatStatus>('idle');
  const [statusText, setStatusText] = useState('');
  const [mode, setMode] = useState<ChatMode>('semantic');

  callbacksRef.current = callbacks;

  const setPhase = (next: ChatStatus, text: string) => {
    setStatus(next);
    setStatusText(text);
  };

  useEffect(() => {
    if (!active || workerRef.current) return;
    if (typeof Worker === 'undefined') {
      setPhase('error', 'This browser cannot run the assistant.');
      return;
    }
    setPhase('loading', 'Initializing portfolio assistant...');
    workerRef.current = startChatWorker({
      onStatus: (step) => setStatusText(loaderStepText(step)),
      onReady: (next) => {
        setMode(next);
        setPhase('ready', READY_TEXT[next]);
      },
      onAnswer: (answer) => {
        if (answer.id !== latestAsk.current) return;
        latestAsk.current = null;
        callbacksRef.current.onAnswer(answer);
      },
      onError: (message) => {
        if (latestAsk.current !== null) {
          latestAsk.current = null;
          callbacksRef.current.onAskError();
          return;
        }
        console.error(message);
        setPhase('error', START_ERROR);
      },
    });
  }, [active]);

  // Clearing the reference lets StrictMode's remount start a fresh worker.
  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );

  const ask = useCallback(
    (query: string, state: ConversationState): boolean => {
      const worker = workerRef.current;
      if (!worker || status !== 'ready') return false;
      const id = nextAskId.current++;
      latestAsk.current = id;
      worker.postMessage({ type: 'ask', id, query, state });
      return true;
    },
    [status],
  );

  // Any reply to the current question is ignored after this call.
  const cancelAsk = useCallback(() => {
    latestAsk.current = null;
  }, []);

  return { status, statusText, mode, ask, cancelAsk };
};
