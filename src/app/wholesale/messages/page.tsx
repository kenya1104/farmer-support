"use client";

import { useEffect, useState, useRef, useCallback } from "react";

interface Producer {
  id: string;
  name: string;
  cropName: string;
  cropId: string;
}

interface MessageItem {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
  attachments: { id: string; fileName: string; filePath: string }[];
}

export default function MessagesPage() {
  const [producers, setProducers] = useState<Producer[]>([]);
  const [selectedProducer, setSelectedProducer] = useState<Producer | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [broadcastCropId, setBroadcastCropId] = useState<string | null>(null);
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [showProducerList, setShowProducerList] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch producer list
  useEffect(() => {
    fetch("/api/messages?action=producers")
      .then((res) => res.json())
      .then((json) => setProducers(json.producers ?? []))
      .catch(() => {});
  }, []);

  // Fetch messages for selected producer
  const fetchMessages = useCallback(() => {
    if (!selectedProducer) return;
    fetch(`/api/messages?producerId=${selectedProducer.id}`)
      .then((res) => res.json())
      .then((json) => setMessages(json.messages ?? []))
      .catch(() => {});
  }, [selectedProducer]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Poll for new messages every 30 seconds
  useEffect(() => {
    if (!selectedProducer) return;
    const interval = setInterval(fetchMessages, 30000);
    return () => clearInterval(interval);
  }, [selectedProducer, fetchMessages]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedProducer) return;

    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipientId: selectedProducer.id,
        cropId: selectedProducer.cropId,
        content: newMessage.trim(),
      }),
    });

    setNewMessage("");
    fetchMessages();
  };

  const handleBroadcast = async () => {
    if (!broadcastMessage.trim() || !broadcastCropId) return;

    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cropId: broadcastCropId,
        content: broadcastMessage.trim(),
        broadcast: true,
      }),
    });

    setBroadcastMessage("");
    setShowBroadcast(false);
  };

  // Unique crop names for broadcast
  const uniqueCrops = Array.from(
    new Map(producers.map((p) => [p.cropId, { id: p.cropId, name: p.cropName }])).values()
  );

  const selectProducer = (producer: Producer) => {
    setSelectedProducer(producer);
    setShowProducerList(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-5rem)]">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">メッセージ</h1>
        <button
          onClick={() => setShowBroadcast(!showBroadcast)}
          className="text-sm bg-[var(--primary)] text-white px-3 py-1.5 rounded hover:bg-[var(--primary-dark)] transition-colors"
        >
          一斉送信
        </button>
      </div>

      {/* Broadcast panel */}
      {showBroadcast && (
        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
          <h2 className="text-sm font-semibold mb-2">一斉送信</h2>
          <select
            value={broadcastCropId ?? ""}
            onChange={(e) => setBroadcastCropId(e.target.value || null)}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
          >
            <option value="">品目を選択</option>
            {uniqueCrops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name}
              </option>
            ))}
          </select>
          <textarea
            value={broadcastMessage}
            onChange={(e) => setBroadcastMessage(e.target.value)}
            placeholder="全生産者へのメッセージを入力..."
            rows={3}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm mb-2 resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowBroadcast(false)}
              className="text-sm px-3 py-1.5 rounded border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              キャンセル
            </button>
            <button
              onClick={handleBroadcast}
              disabled={!broadcastCropId || !broadcastMessage.trim()}
              className="text-sm bg-[var(--primary)] text-white px-3 py-1.5 rounded hover:bg-[var(--primary-dark)] disabled:opacity-50 transition-colors"
            >
              送信
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-1 gap-4 min-h-0">
        {/* Producer list */}
        <div
          className={`${
            showProducerList ? "flex" : "hidden"
          } md:flex flex-col w-full md:w-64 shrink-0 bg-white border border-gray-200 rounded-lg overflow-hidden`}
        >
          <div className="px-3 py-2 bg-[var(--accent)] text-sm font-semibold border-b border-gray-200">
            生産者一覧
          </div>
          <div className="flex-1 overflow-y-auto">
            {producers.length === 0 ? (
              <p className="p-3 text-sm text-gray-500">生産者がいません。</p>
            ) : (
              producers.map((producer) => (
                <button
                  key={`${producer.id}-${producer.cropId}`}
                  onClick={() => selectProducer(producer)}
                  className={`w-full text-left px-3 py-3 text-sm border-b border-gray-100 hover:bg-[var(--accent)] transition-colors ${
                    selectedProducer?.id === producer.id
                      ? "bg-[var(--accent)] font-semibold"
                      : ""
                  }`}
                >
                  <div className="font-medium">{producer.name}</div>
                  <div className="text-xs text-gray-500">{producer.cropName}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat area */}
        <div
          className={`${
            !showProducerList || selectedProducer ? "flex" : "hidden"
          } md:flex flex-col flex-1 bg-white border border-gray-200 rounded-lg overflow-hidden`}
        >
          {!selectedProducer ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              生産者を選択してください
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="px-4 py-3 bg-[var(--accent)] border-b border-gray-200 flex items-center gap-2">
                <button
                  onClick={() => setShowProducerList(true)}
                  className="md:hidden text-sm text-[var(--primary)]"
                >
                  ← 戻る
                </button>
                <span className="font-semibold text-sm">
                  {selectedProducer.name}
                </span>
                <span className="text-xs text-gray-500">
                  ({selectedProducer.cropName})
                </span>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center mt-8">
                    メッセージはありません
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId !== selectedProducer.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                            isMe
                              ? "bg-[var(--primary)] text-white"
                              : "bg-gray-100 text-[var(--foreground)]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          {msg.attachments.length > 0 && (
                            <div className="mt-1 space-y-1">
                              {msg.attachments.map((att) => (
                                <div
                                  key={att.id}
                                  className="text-xs opacity-80"
                                >
                                  📎 {att.fileName}
                                </div>
                              ))}
                            </div>
                          )}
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

              {/* Send form */}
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
