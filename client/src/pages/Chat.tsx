import { useState, useRef, useEffect } from "react";
import ChatHeader from "@/components/ChatHeader";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import EmptyState from "@/components/EmptyState";
import LoadingIndicator from "@/components/LoadingIndicator";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: string[];
  timestamp: string;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // TODO: Replace with actual API call
    setTimeout(() => {
      const mockResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: getMockResponse(content),
        sources: getMockSources(content),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, mockResponse]);
      setIsLoading(false);
    }, 1500);
  };

  // TODO: Remove mock functionality
  const getMockResponse = (question: string) => {
    const lower = question.toLowerCase();
    
    if (lower.includes('python')) {
      return `Based on the CVs, I found 5 candidates with Python experience:

1. John Smith - 5 years of Python development, specializing in backend APIs
2. Sarah Johnson - Python data science expert with 3 years of experience
3. Michael Chen - Full-stack developer with Python backend experience
4. Emma Williams - ML engineer specializing in Python and TensorFlow
5. David Brown - 2 years Python automation scripting`;
    }
    
    if (lower.includes('upc') || lower.includes('graduated')) {
      return `I found 3 candidates who graduated from UPC (Universitat Politècnica de Catalunya):

1. Maria Garcia - Computer Science, 2019
2. Carlos Rodriguez - Software Engineering, 2020
3. Ana Martinez - Data Science, 2021`;
    }
    
    if (lower.includes('machine learning') || lower.includes('ml')) {
      return `Here are candidates with machine learning skills:

1. Emma Williams - ML Engineer, 4 years experience with TensorFlow and PyTorch
2. James Lee - Data Scientist with ML focus, 3 years
3. Sarah Johnson - Applied ML in healthcare analytics, 2 years`;
    }
    
    if (lower.includes('react') || lower.includes('frontend')) {
      return `Frontend developers with React experience:

1. Alex Thompson - Senior React Developer, 6 years experience
2. Jessica Kim - Frontend specialist with React and TypeScript
3. Tom Anderson - Full-stack with React focus, 4 years`;
    }
    
    return `I've searched through all 28 CVs. Based on your query "${question}", I can help you find relevant candidates. Could you provide more specific criteria such as:
- Technical skills (e.g., programming languages, frameworks)
- Years of experience
- Education background
- Industry experience
- Specific roles or positions`;
  };

  // TODO: Remove mock functionality
  const getMockSources = (question: string): string[] => {
    const lower = question.toLowerCase();
    
    if (lower.includes('python')) {
      return ['John_Smith_CV.pdf', 'Sarah_Johnson_CV.pdf', 'Michael_Chen_CV.pdf'];
    }
    if (lower.includes('upc')) {
      return ['Maria_Garcia_CV.pdf', 'Carlos_Rodriguez_CV.pdf', 'Ana_Martinez_CV.pdf'];
    }
    if (lower.includes('machine learning') || lower.includes('ml')) {
      return ['Emma_Williams_CV.pdf', 'James_Lee_CV.pdf', 'Sarah_Johnson_CV.pdf'];
    }
    if (lower.includes('react')) {
      return ['Alex_Thompson_CV.pdf', 'Jessica_Kim_CV.pdf', 'Tom_Anderson_CV.pdf'];
    }
    
    return [];
  };

  return (
    <div className="flex flex-col h-screen">
      <ChatHeader cvCount={28} />
      
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 py-6">
          {messages.length === 0 ? (
            <EmptyState onQuestionClick={handleSendMessage} />
          ) : (
            <div className="space-y-6">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                  sources={message.sources}
                  timestamp={message.timestamp}
                />
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <LoadingIndicator />
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>
      
      <ChatInput onSend={handleSendMessage} disabled={isLoading} />
    </div>
  );
}
