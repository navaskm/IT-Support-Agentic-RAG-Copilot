import type { ChatApiResponse } from "@/types/chat";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function sendMessage(
  question: string
): Promise<ChatApiResponse> {
  if (!API_URL) {
    throw new Error("Backend API URL is not configured.");
  }

  const response = await fetch(`${API_URL}/api/chat`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      question,
    }),
  });

  if (!response.ok) {
    let errorMessage = "Something went wrong.";

    try {
      const errorData = await response.json();
      errorMessage =
        errorData.detail || errorData.message || errorMessage;
    } catch {
      // Keep the default error message.
    }

    throw new Error(errorMessage);
  }

  const data: ChatApiResponse = await response.json();

  if (!data.answer) {
    throw new Error("Invalid response received from the server.");
  }

  return {
    ...data,
    citations: data.citations ?? [],
    trace: data.trace ?? [],
  };
}