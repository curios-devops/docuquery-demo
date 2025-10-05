import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkflowStep {
  number: number;
  label: string;
  completed: boolean;
}

interface WorkflowIndicatorProps {
  cvCount: number;
}

export function WorkflowIndicator({ cvCount }: WorkflowIndicatorProps) {
  const steps: WorkflowStep[] = [
    {
      number: 1,
      label: "Generate CVs",
      completed: cvCount > 0
    },
    {
      number: 2,
      label: "Process RAG",
      completed: false // We can track this later with an embeddings check
    },
    {
      number: 3,
      label: "Chat Ready",
      completed: cvCount > 0
    }
  ];

  return (
    <div className="flex items-center justify-center gap-2 py-3 px-4 bg-muted/50 rounded-lg">
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-center gap-2">
          {/* Step indicator */}
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors",
                step.completed
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted-foreground/20 text-muted-foreground"
              )}
            >
              {step.completed ? (
                <Check className="h-4 w-4" />
              ) : (
                <span>{step.number}</span>
              )}
            </div>
            <span
              className={cn(
                "text-sm font-medium transition-colors",
                step.completed ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {step.label}
            </span>
          </div>

          {/* Arrow between steps */}
          {index < steps.length - 1 && (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      ))}
    </div>
  );
}
