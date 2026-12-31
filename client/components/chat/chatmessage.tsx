import {
  Bot,
  User,
  Globe,
  Database,
  MessageCircle,
  AlertCircle,
  ExternalLink,
  FileText,
} from "lucide-react";

import type { ChatMessage as ChatMessageType } from "@/types/chat";

import AgentTrace from "./agenttrace";

interface Props {
  message: ChatMessageType;
}

function getSourceInfo(source?: string) {
  switch (source) {
    case "private_kb":
      return {
        label: "Private Knowledge Base",
        icon: Database,
        color: "bg-teal-50 text-teal-700",
      };

    case "web":
    case "web_search":
      return {
        label: "External Web Search",
        icon: Globe,
        color: "bg-blue-50 text-blue-700",
      };

    case "direct":
      return {
        label: "Direct Response",
        icon: MessageCircle,
        color: "bg-slate-100 text-slate-700",
      };

    case "insufficient_evidence":
      return {
        label: "Insufficient Evidence",
        icon: AlertCircle,
        color: "bg-amber-50 text-amber-700",
      };

    default:
      return null;
  }
}

export default function ChatMessage({ message }: Props) {
  const isUser = message.role === "user";
  const source = getSourceInfo(message.sourceUsed);

  return (
    <div
      className={`flex gap-3 ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {/* Avatar */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          isUser
            ? "bg-slate-800 text-white"
            : "bg-teal-600 text-white"
        }`}
      >
        {isUser ? <User size={18} /> : <Bot size={19} />}
      </div>

      <div
        className={`min-w-0 max-w-[85%] ${
          isUser ? "items-end" : "items-start"
        } flex flex-col`}
      >
        <p className="mb-1.5 text-xs font-semibold text-slate-500">
          {isUser ? "You" : "IT Copilot"}
        </p>

        {/* Message */}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-7 ${
            isUser
              ? "rounded-tr-sm bg-teal-600 text-white"
              : "rounded-tl-sm border border-slate-200 bg-white text-slate-700"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">
            {message.content}
          </p>
        </div>

        {/* Source */}
        {!isUser && source && (
          <div
            className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium ${source.color}`}
          >
            <source.icon size={13} />
            {source.label}
          </div>
        )}

        {/* Citations */}
        {!isUser &&
          message.citations &&
          message.citations.length > 0 && (
            <div className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-center gap-2">
                <FileText size={15} className="text-teal-600" />

                <span className="text-xs font-semibold text-slate-700">
                  Sources
                </span>
              </div>

              <div className="space-y-2">
                {message.citations.map((citation, index) => (
                  <div
                    key={`${citation.title}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <span className="min-w-0 truncate text-xs text-slate-600">
                      {citation.title}
                    </span>

                    {citation.url &&
                      /^https?:\/\//i.test(citation.url) && (
                        <a
                          href={citation.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 text-teal-600 hover:text-teal-800"
                          aria-label={`Open ${citation.title}`}
                        >
                          <ExternalLink size={14} />
                        </a>
                      )}
                  </div>
                ))}
              </div>
            </div>
          )}

        {/* Execution Trace */}
        {!isUser && message.trace && (
          <div className="w-full">
            <AgentTrace trace={message.trace} />
          </div>
        )}

        <span className="mt-2 text-[10px] text-slate-400">
          {message.createdAt.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>
    </div>
  );
}
