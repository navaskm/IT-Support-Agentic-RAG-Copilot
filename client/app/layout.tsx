import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IT Copilot | Agentic RAG Assistant",
  description:
    "An AI-powered enterprise IT support assistant using Agentic RAG, LangGraph and Groq.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}