"use client";

import { useState, useRef, useEffect } from "react";
import { starterMessage, systemPrompt } from "@/lib/data";
import ChatBubble from "@/lib/components/ChatBubble";
import TypingIndicator from "@/lib/components/TypingIndicator";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([starterMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;

    const userMsg: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);
    setError(null);

    try {
      const history = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("https://api.llm7.io/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            { role: "system", content: systemPrompt },
            ...history,
            { role: "user", content: trimmed },
          ],
        }),
      });

      if (!res.ok) {
        throw new Error("API request failed");
      }

      const data = await res.json();
      const replyText = data.choices?.[0]?.message?.content;
      if (!replyText) {
        throw new Error("Empty reply");
      }

      const assistantMsg: Message = { role: "assistant", content: replyText };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError("Sorry, something went wrong. Try again.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([starterMessage]);
    setError(null);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shadow-sm">
        <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-lg">
          S
        </div>
        <div>
          <h1 className="text-lg font-semibold text-gray-800">Socratic Tutor</h1>
          <p className="text-sm text-gray-500">Your study buddy for deep learning</p>
        </div>
        <button
          onClick={handleClear}
          className="ml-auto text-sm text-gray-400 hover:text-red-500 transition"
          title="Clear chat"
        >
          Clear
        </button>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.map((msg, idx) => (
          <ChatBubble key={idx} message={msg} />
        ))}
        {isTyping && <TypingIndicator />}
        {error && (
          <div className="text-center text-sm text-red-500 py-2">{error}</div>
        )}
      </div>

      {/* Input bar */}
      <div className="border-t border-gray-200 bg-white px-4 py-3">
        <div className="flex gap-2 max-w-3xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question…"
            disabled={isTyping}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="px-5 py-2 bg-indigo-500 text-white rounded-full hover:bg-indigo-600 disabled:opacity-40 transition"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
