import { Card } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";

interface SampleQuestionsProps {
  onQuestionClick: (question: string) => void;
}

const questions = [
  "Who has experience with Python?",
  "Which candidates graduated from UPC?",
  "Find candidates with machine learning skills",
  "Show me frontend developers with React experience",
  "Who has worked in startups?",
  "List candidates with PhD degrees"
];

export default function SampleQuestions({ onQuestionClick }: SampleQuestionsProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Lightbulb className="w-4 h-4" />
        <h3 className="text-sm font-medium">Try asking:</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {questions.map((question, idx) => (
          <Card
            key={idx}
            className="p-4 hover-elevate active-elevate-2 cursor-pointer transition-all"
            onClick={() => onQuestionClick(question)}
            data-testid={`card-sample-question-${idx}`}
          >
            <p className="text-sm text-foreground">{question}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
