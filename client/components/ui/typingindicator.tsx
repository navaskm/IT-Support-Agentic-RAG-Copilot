import { Bot } from "lucide-react";

export default function TypingIndicator() {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
        <Bot size={19} />
      </div>

      <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500" />
        </div>

        <p className="mt-2 text-xs text-slate-400">
          Agent is processing your question...
        </p>
      </div>
    </div>
  );
}
