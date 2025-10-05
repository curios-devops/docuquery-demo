import { useState, useRef, useEffect } from "react";
import ChatHeader from "@/components/ChatHeader";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import EmptyState from "@/components/EmptyState";
import LoadingIndicator from "@/components/LoadingIndicator";
import CVGenerationModal from "@/components/CVGenerationModal";
import { PDFUploadModal } from "@/components/PDFUploadModal";
import { Button } from "@/components/ui/button";
import { FileText, Check } from "lucide-react";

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
  const [cvCount, setCvCount] = useState<number>(0);
  const [showCVModal, setShowCVModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [ragProcessed, setRagProcessed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch system status on mount - don't auto-show modal
  useEffect(() => {
    fetch('/api/status')
      .then(res => res.json())
      .then(data => {
        if (data.cvsLoaded) {
          setCvCount(data.cvsLoaded);
        }
      })
      .catch(err => {
        console.error('Failed to fetch status:', err);
      });
  }, []);

  const handleGenerationComplete = () => {
    // Refresh the CV count
    fetch('/api/status')
      .then(res => res.json())
      .then(data => {
        setCvCount(data.cvsLoaded || 0);
      })
      .catch(err => console.error('Failed to refresh status:', err));
  };

  const handleSendMessage = async (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: content }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.answer,
        sources: data.sources,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Sorry, I encountered an error processing your question. Please make sure the server is running and the OpenAI API key is configured.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen">
      <ChatHeader cvCount={cvCount} />
      
      {/* Ready Status Banner */}
      {ragProcessed && cvCount > 0 && (
        <div className="border-b bg-green-50 dark:bg-green-950/20">
          <div className="max-w-5xl mx-auto px-4 py-3">
            <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
              <div className="flex items-center justify-center w-5 h-5 rounded-full bg-green-700 dark:bg-green-400">
                <Check className="h-3 w-3 text-white dark:text-green-950" />
              </div>
              <span className="font-medium">Ready to ask questions about {cvCount} CVs</span>
            </div>
          </div>
        </div>
      )}
      
      {/* Toolbar with action buttons */}
      <div className="border-b bg-background">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <div className="flex items-center gap-3">
            <Button 
              variant="default"
              size="lg"
              onClick={() => setShowCVModal(true)}
              className="gap-2 font-semibold shadow-sm hover:shadow-md transition-all"
            >
              <FileText className="h-4 w-4" />
              1. Generate CVs
            </Button>
            <PDFUploadModal 
              disabled={cvCount === 0} 
              onComplete={() => setRagProcessed(true)}
            />
          </div>
        </div>
      </div>
      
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
      
      <CVGenerationModal
        isOpen={showCVModal}
        onClose={() => setShowCVModal(false)}
        onGenerationComplete={handleGenerationComplete}
      />
    </div>
  );
}
