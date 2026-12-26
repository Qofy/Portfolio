import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { X, Send, RotateCcw } from 'lucide-react';
import '../../styles/components/ChatBox.scss';
import knowledgeBase from '../../data/chatbot/knowledge.json';
import type { KnowledgeBase, KnowledgeEntry } from '../../lib/chatbot/types';
import { greetingText, suggestedQuestions } from '../../lib/chatbot/suggestions';
import { useChatbot } from '../../hooks/useChatbot';
import { SuggestedQuestions } from '../chatbot/SuggestedQuestions';

const entries = new Map<string, KnowledgeEntry>(
  (knowledgeBase as KnowledgeBase).entries.map((entry) => [entry.id, entry]),
);

export function ChatBox({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const greeting = useMemo(() => greetingText(entries), []);
  const chat = useChatbot(isOpen, greeting);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const ready = chat.status === 'ready';
  const canSend = ready && !chat.busy;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages, chat.busy]);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSend || !inputValue.trim()) return;
    chat.send(inputValue);
    setInputValue('');
  };

  return (
    <div className="chatbox-overlay">
      <div className="chatbox-container">
        <div className="chatbox-header">
          <h3>Chat with Kofi</h3>
          <div className="chatbox-header-actions">
            <button className="clear-btn" onClick={chat.clear} title="Clear conversation" aria-label="Clear conversation">
              <RotateCcw size={16} />
            </button>
            <button className="close-btn" onClick={onClose} aria-label="Close chat">
              <X size={20} />
            </button>
          </div>
        </div>

        {(!ready || chat.mode === 'keyword') && (
          <p className="chatbox-status" role="status">{chat.statusText}</p>
        )}

        <div className="chatbox-messages">
          {chat.messages.map((message) => (
            <div key={message.id} className={`message ${message.role}`}>
              <div className="message-content">{message.text}</div>
            </div>
          ))}
          {chat.busy && (
            <div className="message assistant">
              <div className="message-content typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {canSend && (
          <SuggestedQuestions questions={suggestedQuestions(chat.state, entries)} onSelect={chat.send} />
        )}

        <form onSubmit={handleSubmit} className="chatbox-input-form">
          <input
            type="text"
            placeholder={ready ? 'Ask me about Kofi...' : chat.statusText}
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            disabled={!canSend}
            className="chatbox-input"
            aria-label="Your question"
          />
          <button type="submit" disabled={!canSend || !inputValue.trim()} className="send-btn" aria-label="Send message">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
