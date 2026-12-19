"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { MarkdownRenderer } from "@/components/markdown-renderer";

interface ChatPanelProps {
  projectId: string;
  chatId: string;
  initialMessages: UIMessage[];
}

export function ChatPanel({
  projectId,
  chatId,
  initialMessages,
}: ChatPanelProps) {
  const [input, setInput] = useState("");

  const { messages, sendMessage, status, error, stop } = useChat({
    id: chatId,
    messages: initialMessages,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { projectId, chatId },
    }),
  });

  const isLoading = status === "submitted" || status === "streaming";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    sendMessage({ text: input });
    setInput("");
  };

  return (
    <section className="rounded-lg border p-4 space-y-4">
      <h2 className="font-semibold">AI RFC Assistant</h2>

      {/* Message History */}
      <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <p className="text-sm text-gray-500">
            Ask anything about this project&apos;s RFCs—e.g., &quot;Summarize
            the architecture&quot; or &quot;What risks are missing?&quot;
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg p-3 text-sm ${
                msg.role === "user"
                  ? "ml-8 bg-black text-white"
                  : "mr-8 bg-gray-100 text-gray-900"
              }`}
            >
              {msg.role === "assistant" ? (
                <MarkdownRenderer
                  content={msg.parts
                    .filter((part) => part.type === "text")
                    .map((part) => part.text)
                    .join("")}
                />
              ) : (
                <div className="whitespace-pre-wrap">
                  {msg.parts
                    .filter((part) => part.type === "text")
                    .map((part, idx) => (
                      <span key={idx}>{part.text}</span>
                    ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600">
          Error: {error.message || "Something went wrong."}
        </p>
      )}

      {/* Prompt Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your RFCs..."
          disabled={isLoading}
          className="flex-1 rounded border p-2 text-sm disabled:opacity-50"
        />
        {isLoading ? (
          <button
            type="button"
            onClick={stop}
            className="rounded border border-red-300 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Send
          </button>
        )}
      </form>
    </section>
  );
}
