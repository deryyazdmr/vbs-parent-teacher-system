"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";

type Message = {
  id: string;
  content: string;
  createdAt: string | Date;
  senderId: string;
  senderName: string;
  isRead: boolean;
};

type ParentMessageThreadProps = {
  initialMessages: Message[];
  userId: string;
  receiverId: string;
  studentId: string;
  availabilityText: string;
  placeholderText: string;
};

function formatMessageDate(dateInput: string | Date) {
  const date = new Date(dateInput);
  return date.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ParentMessageThread({
  initialMessages,
  userId,
  receiverId,
  studentId,
  availabilityText,
  placeholderText,
}: ParentMessageThreadProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const lastFetchedTimeRef = useRef<string>(
    initialMessages.length > 0
      ? new Date(initialMessages[initialMessages.length - 1].createdAt).toISOString()
      : new Date(0).toISOString()
  );

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    threadEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    setMessages(initialMessages);
    lastFetchedTimeRef.current = initialMessages.length > 0
      ? new Date(initialMessages[initialMessages.length - 1].createdAt).toISOString()
      : new Date(0).toISOString();
    
    const timeout = setTimeout(() => scrollToBottom("auto"), 50);
    return () => clearTimeout(timeout);
  }, [initialMessages, receiverId]);

  // Polling for parent side
  useEffect(() => {
    if (!receiverId) return;

    const pollInterval = setInterval(async () => {
      try {
        const url = `/api/messages?chatPartnerId=${encodeURIComponent(receiverId)}&lastMessageTime=${encodeURIComponent(lastFetchedTimeRef.current)}`;
        const res = await fetch(url);
        if (!res.ok) return;

        const data = await res.json();
        if (data.messages && data.messages.length > 0) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const newMessages = data.messages.filter((m: Message) => !existingIds.has(m.id));
            if (newMessages.length === 0) return prev;

            let updated = [...prev];
            const optimisticMessages = updated.filter((m) => m.id.startsWith("optimistic-"));

            for (const newMsg of newMessages) {
              const matchingOptimistic = optimisticMessages.find(
                (opt) => opt.content === newMsg.content && opt.senderId === newMsg.senderId
              );

              if (matchingOptimistic) {
                updated = updated.map((m) => (m.id === matchingOptimistic.id ? newMsg : m));
                const optIndex = optimisticMessages.indexOf(matchingOptimistic);
                if (optIndex > -1) optimisticMessages.splice(optIndex, 1);
              } else {
                updated.push(newMsg);
              }
            }

            lastFetchedTimeRef.current = new Date(newMessages[newMessages.length - 1].createdAt).toISOString();
            
            setTimeout(() => scrollToBottom("smooth"), 50);
            return updated;
          });
        }
      } catch (err) {
        console.error("Failed to poll messages:", err);
      }
    }, 4000);

    return () => clearInterval(pollInterval);
  }, [receiverId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isSending || !receiverId) return;

    setError(null);
    setInputValue("");
    setIsSending(true);

    const tempId = `optimistic-${Date.now()}`;
    const optimisticMessage: Message = {
      id: tempId,
      content: trimmed,
      createdAt: new Date().toISOString(),
      senderId: userId,
      senderName: "Siz",
      isRead: false,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setTimeout(() => scrollToBottom("smooth"), 30);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId,
          content: trimmed,
          studentId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        if (res.status === 403 && data.error === "outside-hours") {
          throw new Error(availabilityText);
        }
        throw new Error(data.error || "Mesaj gönderilemedi.");
      }

      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) {
            return prev.filter((m) => m.id !== tempId);
          }
          return prev.map((m) => (m.id === tempId ? data.message : m));
        });
        lastFetchedTimeRef.current = new Date(data.message.createdAt).toISOString();
      }
    } catch (err: any) {
      setError(err.message || "Mesaj gönderilirken bir hata oluştu.");
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Messages Area */}
      <section className="chat-body">
        {error && <p className="chat-error">{error}</p>}

        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <MessageCircle size={32} />
              <p>Henüz mesaj yok</p>
            </div>
          ) : (
            messages.map((message) => {
              const isMine = message.senderId === userId;
              const isOptimistic = message.id.startsWith("optimistic-");

              return (
                <article
                  key={message.id}
                  className={`chat-bubble ${isMine ? "mine" : "theirs"} ${isOptimistic ? "opacity-70" : ""}`}
                >
                  {!isMine && <span className="chat-bubble-name">{message.senderName}</span>}
                  <p>{message.content}</p>
                  <span className="chat-bubble-time">{formatMessageDate(message.createdAt)}</span>
                </article>
              );
            })
          )}
          <div ref={threadEndRef} />
        </div>
      </section>

      {/* Input Bar */}
      <form onSubmit={handleSend} className="chat-input-bar">
        <input
          type="text"
          value={inputValue}
          placeholder={receiverId ? placeholderText : "Öğretmen atanmadı"}
          disabled={!receiverId || isSending}
          onChange={(e) => setInputValue(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" disabled={!receiverId || isSending || !inputValue.trim()} aria-label="Gönder">
          <Send size={18} />
        </button>
      </form>
    </>
  );
}
