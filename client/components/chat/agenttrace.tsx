"use client";

import { useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from "lucide-react";

interface AgentTraceProps {
  trace: string[];
}

export default function AgentTrace({
  trace,
}: AgentTraceProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!trace || trace.length === 0) return null;

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-teal-600" />

          <span className="text-xs font-semibold text-slate-700">
            Agent execution trace
          </span>

          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
            {trace.length} steps
          </span>
        </div>

        {isOpen ? (
          <ChevronUp size={16} className="text-slate-400" />
        ) : (
          <ChevronDown size={16} className="text-slate-400" />
        )}
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 px-4 py-3">
          <div className="space-y-3">
            {trace.map((step, index) => (
              <div key={index} className="flex items-start gap-3">
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0 text-teal-600"
                />

                <div>
                  <p className="text-xs font-medium text-slate-700">
                    Step {index + 1}
                  </p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {step}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
