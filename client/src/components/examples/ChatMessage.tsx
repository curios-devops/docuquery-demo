import ChatMessage from '../ChatMessage';

export default function ChatMessageExample() {
  return (
    <div className="space-y-4 p-4">
      <ChatMessage
        role="user"
        content="Who has experience with Python?"
        timestamp="2:30 PM"
      />
      <ChatMessage
        role="assistant"
        content="Based on the CVs, I found 5 candidates with Python experience:

1. John Smith - 5 years of Python development
2. Sarah Johnson - Python data science expert with 3 years
3. Michael Chen - Full-stack developer with Python backend experience
4. Emma Williams - ML engineer specializing in Python
5. David Brown - 2 years Python automation scripting"
        sources={["John_Smith_CV.pdf", "Sarah_Johnson_CV.pdf", "Michael_Chen_CV.pdf"]}
        timestamp="2:30 PM"
      />
    </div>
  );
}
