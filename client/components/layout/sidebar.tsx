"use client";

import {
  Bot,
  Plus,
  MessageSquare,
  PanelLeftClose,
  Settings,
  CircleHelp,
  ShieldCheck,
} from "lucide-react";
import AdminDocumentUpload from "@/components/admin/admindocumentupload";

interface SidebarProps {
  onNewChat: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  onNewChat,
  isOpen,
  onClose,
}: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Bot size={21} />
            </div>

            <div>
              <h1 className="text-sm font-bold text-slate-900">
                IT Copilot
              </h1>
              <p className="text-[11px] text-slate-500">
                Agentic RAG Assistant
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <PanelLeftClose size={18} />
          </button>
        </div>

        {/* New Chat */}
        <div className="p-4">
          <button
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <Plus size={18} />
            New conversation
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-4">
          <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <div className="flex items-center gap-3 rounded-xl bg-teal-50 px-3 py-3 text-sm font-medium text-teal-700">
            <MessageSquare size={17} />
            AI Assistant
          </div>

          <div className="mt-8">
            <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              System
            </p>

            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600">
              <ShieldCheck size={17} />
              Enterprise Support
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600">
            <CircleHelp size={17} />
            Help & Support
          </div>

          <div className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600">
            <Settings size={17} />
            Settings
          </div>

          <AdminDocumentUpload />

          <div className="mt-4 rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              IT Support Copilot
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Powered by Agentic RAG
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
