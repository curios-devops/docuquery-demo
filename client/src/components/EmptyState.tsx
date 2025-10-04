import { MessageSquare } from "lucide-react";
import SampleQuestions from "./SampleQuestions";

interface EmptyStateProps {
  onQuestionClick: (question: string) => void;
}

export default function EmptyState({ onQuestionClick }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
        <MessageSquare className="w-8 h-8 text-primary" />
      </div>
      <h2 className="text-2xl font-semibold mb-2">What would you like to know?</h2>
      <p className="text-muted-foreground mb-8 text-center max-w-md">
        Ask questions about the candidate CVs using natural language. I'll search through all resumes to find the information you need.
      </p>
      <div className="w-full max-w-4xl">
        <SampleQuestions onQuestionClick={onQuestionClick} />
      </div>
    </div>
  );
}
