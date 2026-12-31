export type SourceType =
  | "private_kb"
  | "web_search"
  | "web"
  | "direct"
  | "insufficient_evidence";

export interface Citation {
  title: string;
  url: string;
  type: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sourceUsed?: string;
  citations?: Citation[];
  trace?: string[];
  createdAt: Date;
}

export interface ChatApiResponse {
  answer: string;
  source_used: string;
  citations: Citation[];
  trace: string[];
  question?: string;
  retry_count?: number;
}