"use client";

import { useEffect, useState, useRef, useCallback } from "react";

interface MessageItem {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
  isMine: boolean;
}

export default function ProducerMessagesPage() {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch messages
  const fetchMessages = useCallback(() => {
    fetch("/api/messages")
      .then((res) => res.json())
      .then((json) => {
        setMessages(json.messages ?? []);
        if (json.userId) setUserId(json.userId);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Poll every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchMessages, 30000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: newMessage.trim(),
      }),
    });

    setNewMessage("");
    fetchMessages();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <h1 className="text-xl font-bold mb-3">メッセージ</h1>

      {/* Messages area */}
      <div className="flex-1 bg-white border border-gray-200 rounded-lg overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <p className="text-sm text-gray-400 text-center mt-8">
              メッセージはありません
            </p>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderId === userId || msg.isMine;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                      isMe
                        ? "bg-[var(--primary)] text-white"
                        : "bg-gray-100 text-[var(--foreground)]"
                    }`}
                  >
                    {!isMe && (
                      <p
                        className={`text-xs font-medium mb-1 ${
                          isMe ? "text-white/80" : "text-[var(--primary)]"
                        }`}
                      >
                        {msg.senderName}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    <div
                      className={`text-[10px] mt-1 ${
                        isMe ? "text-white/70" : "text-gray-400"
                      }`}
                    >
                      {new Date(msg.createdAt).toLocaleString("ja-JP", {
                        month: "numeric",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-gray-200 p-3 flex gap-2">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="メッセージを入力..."
            rows={1}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
          />
          <button
            onClick={handleSend}
            disabled={!newMessage.trim()}
            className="bg-[var(--primary)] text-white px-4 py-2 rounded text-sm hover:bg-[var(--primary-dark)] disabled:opacity-50 transition-colors shrink-0"
          >
            送信
          </button>
        </div>
      </div>
    </div>
  );
}
