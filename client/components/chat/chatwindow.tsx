"use client";

import { useEffect, useRef, useState } from "react";

import {
  Bot,
  Menu,
  ShieldCheck,
  Sparkles,
  Database,
  Globe,
  LockKeyhole,
} from "lucide-react";

import { sendMessage } from "@/lib/api";

import type { ChatMessage as ChatMessageType } from "@/types/chat";

import ChatMessage from "./chatmessage";
import ChatInput from "./chatinput";
import TypingIndicator from "../ui/typingindicator";

interface Props {
  resetKey: number;
  onMenuClick: () => void;
}

const suggestions = [
  {
    icon: LockKeyhole,
    title: "Password Reset",
    description: "How can I reset my company password?",
  },
  {
    icon: ShieldCheck,
    title: "MFA Support",
    description: "How do I configure multi-factor authentication?",
  },
  {
    icon: Database,
    title: "VPN Connection",
    description: "How can I troubleshoot VPN connection issues?",
  },
  {
    icon: Globe,
    title: "Software Access",
    description: "How do I request access to company software?",
  },
];

export default function ChatWindow({
  resetKey,
  onMenuClick,
}: Props) {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([]);
    setError("");
  }, [resetKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  const handleSend = async (question: string) => {
    if (loading) return;

    setError("");

    const userMessage: ChatMessageType = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
      createdAt: new Date(),
    };

    setMessages((previous) => [...previous, userMessage]);
    setLoading(true);

    try {
      const response = await sendMessage(question);

      const assistantMessage: ChatMessageType = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        sourceUsed: response.source_used,
        citations: response.citations,
        trace: response.trace,
        createdAt: new Date(),
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the AI assistant."
      );
    } finally {
      setLoading(false);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#f8fafc]">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={20} />
          </button>

          <div>
            <h2 className="text-sm font-bold text-slate-800">
              AI Assistant
            </h2>
            <p className="text-[11px] text-slate-500">
              Enterprise IT Support
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal-500" />
          <span className="text-[11px] font-semibold text-teal-700">
            AI Assistant
          </span>
        </div>
      </header>

      {/* Conversation */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8">
          {!hasMessages ? (
            /* Welcome Screen */
            <div className="flex min-h-[65vh] flex-col items-center justify-center">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/20">
                <Bot size={34} />
              </div>

              <div className="text-center">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700">
                  <Sparkles size={14} />
                  Agentic RAG Powered Assistant
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  How can I help you today?
                </h1>

                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                  Ask questions about company IT policies,
                  technical issues, passwords, VPN,
                  security and software access.
                </p>
              </div>

              {/* Suggestions */}
              <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
                {suggestions.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.title}
                      onClick={() =>
                        handleSend(item.description)
                      }
                      disabled={loading}
                      className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/50"
                    >
                      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-600 transition group-hover:bg-teal-100">
                        <Icon size={18} />
                      </div>

                      <h3 className="text-sm font-semibold text-slate-800">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <p className="mt-8 text-xs text-slate-400">
                AI-generated answers should be verified for
                critical IT operations.
              </p>
            </div>
          ) : (
            /* Chat Messages */
            <div className="space-y-8">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                />
              ))}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="mt-8">
              <TypingIndicator />
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">
                Unable to get a response
              </p>
              <p className="mt-1">{error}</p>
              <p className="mt-2 text-xs text-red-500">
                Check whether your FastAPI backend is running.
              </p>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <ChatInput
            onSend={handleSend}
            disabled={loading}
          />

          <p className="mt-3 text-center text-[10px] text-slate-400">
            AI responses may contain inaccuracies. Verify
            important IT instructions with your IT team.
          </p>
        </div>
      </div>
    </main>
  );
}
