import { cn } from "@/lib/utils";
import { Sparkles, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  sources?: string[];
  timestamp?: string;
}

export default function ChatMessage({ role, content, sources, timestamp }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className={cn("flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
      )}
      
      <div className={cn("flex flex-col gap-2 max-w-3xl", isUser ? "items-end" : "items-start")}>
        <div
          className={cn(
            "px-4 py-3 rounded-2xl",
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-card-border"
          )}
        >
          <p className="text-base leading-relaxed whitespace-pre-wrap">{content}</p>
        </div>
        
        {sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-2 px-2">
            {sources.map((source, idx) => (
              <Badge
                key={idx}
                variant="secondary"
                className="text-xs font-normal hover-elevate cursor-pointer"
                data-testid={`badge-source-${idx}`}
              >
                <span className="text-chart-2">●</span>
                <span className="ml-1">{source}</span>
              </Badge>
            ))}
          </div>
        )}
        
        {timestamp && (
          <span className="text-xs text-muted-foreground px-2">{timestamp}</span>
        )}
      </div>
      
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
          <User className="w-4 h-4 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
