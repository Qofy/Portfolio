import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyConversation, type ConversationState } from '../lib/chatbot/conversation';
import { CHATBOT_CONFIG } from '../lib/chatbot/config';
import { ERROR_TEXT, type AnswerMessage } from './chatWorkerClient';
import { useChatWorker } from './useChatWorker';

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

// Chat messages, busy state, and conversation context. The worker is in useChatWorker.
export const useChatbot = (active: boolean, greeting: string) => {
  const nextId = useRef(1);
  const askStartedAt = useRef(0);
  const replyTimer = useRef<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<ConversationState>(emptyConversation);
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 0, role: 'assistant', text: greeting }]);

  const addMessage = useCallback(
    (role: ChatMessage['role'], text: string) =>
      setMessages((prev) => [...prev, { id: nextId.current++, role, text }]),
    [],
  );

  const cancelReply = useCallback(() => {
    if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
    replyTimer.current = null;
  }, []);

  // Keeps the typing dots visible until the minimum reply delay has passed.
  const showAnswer = useCallback(
    ({ text, state: nextState }: AnswerMessage) => {
      const remaining = CHATBOT_CONFIG.replyDelayMs - (Date.now() - askStartedAt.current);
      replyTimer.current = window.setTimeout(() => {
        replyTimer.current = null;
        setState(nextState);
        addMessage('assistant', text);
        setBusy(false);
      }, Math.max(0, remaining));
    },
    [addMessage],
  );

  const handleAskError = useCallback(() => {
    addMessage('assistant', ERROR_TEXT);
    setBusy(false);
  }, [addMessage]);

  const { status, statusText, mode, ask, cancelAsk } = useChatWorker(active, {
    onAnswer: showAnswer,
    onAskError: handleAskError,
  });

  useEffect(() => () => cancelReply(), [cancelReply]);

  const send = useCallback(
    (text: string) => {
      const query = text.trim();
      if (busy || !query) return;
      askStartedAt.current = Date.now();
      if (!ask(query, state)) return;
      addMessage('user', query);
      setBusy(true);
    },
    [busy, ask, state, addMessage],
  );

  const clear = useCallback(() => {
    cancelAsk();
    cancelReply();
    setBusy(false);
    setMessages([{ id: nextId.current++, role: 'assistant', text: greeting }]);
    setState(emptyConversation());
  }, [cancelAsk, cancelReply, greeting]);

  return { status, statusText, mode, busy, state, messages, send, clear };
};
