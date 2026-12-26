interface SuggestedQuestionsProps {
  questions: string[];
  onSelect: (question: string) => void;
}

// Buttons for suggested follow-up questions. Clicking one sends it as a message.
export function SuggestedQuestions({ questions, onSelect }: SuggestedQuestionsProps) {
  if (questions.length === 0) return null;

  return (
    <div className="chatbox-suggestions" role="group" aria-label="Suggested questions">
      {questions.map((question) => (
        <button key={question} type="button" className="suggestion-btn" onClick={() => onSelect(question)}>
          {question}
        </button>
      ))}
    </div>
  );
}
