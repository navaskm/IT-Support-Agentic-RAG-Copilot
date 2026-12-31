"use client";

import { useState, KeyboardEvent } from "react";
import { ArrowUp, Paperclip } from "lucide-react";

interface Props {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatInput({
  onSend,
  disabled = false,
}: Props) {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    const trimmed = message.trim();

    if (!trimmed || disabled) return;

    onSend(trimmed);
    setMessage("");
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-100">
      <textarea
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask anything about IT support..."
        disabled={disabled}
        rows={2}
        className="max-h-32 min-h-12 w-full resize-none bg-transparent px-2 py-2 text-sm text-slate-700 outline-none placeholder:text-slate-400 disabled:opacity-50"
      />

      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled
            title="Document upload is not connected yet"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-slate-400"
          >
            <Paperclip size={15} />
            <span>Attach files</span>
          </button>

          <span className="hidden text-[11px] text-slate-400 sm:inline">
            Shift + Enter for new line
          </span>
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={!message.trim() || disabled}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          aria-label="Send message"
        >
          <ArrowUp size={19} />
        </button>
      </div>
    </div>
  );
}
