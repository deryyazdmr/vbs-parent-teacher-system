"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

type Message = {
  id: string;
  content: string;
  createdAt: string | Date;
  senderId: string;
  senderName: string;
  isRead: boolean;
};

type TeacherMessageThreadProps = {
  initialMessages: Message[];
  classCode: string;
  userId: string;
  receiverId: string;
  parentName: string;
  studentNames: string;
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

export default function TeacherMessageThread({
  initialMessages,
  classCode,
  userId,
  receiverId,
  parentName,
  studentNames,
}: TeacherMessageThreadProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  
  const threadContainerRef = useRef<HTMLDivElement>(null);
  const lastFetchedTimeRef = useRef<string>(
    initialMessages.length > 0
      ? new Date(initialMessages[initialMessages.length - 1].createdAt).toISOString()
      : new Date(0).toISOString()
  );

  // Auto scroll to bottom
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    if (threadContainerRef.current) {
      threadContainerRef.current.scrollTo({
        top: threadContainerRef.current.scrollHeight,
        behavior,
      });
    }
  };

  // Scroll to bottom on mount or active chat change
  useEffect(() => {
    setMessages(initialMessages);
    lastFetchedTimeRef.current = initialMessages.length > 0
      ? new Date(initialMessages[initialMessages.length - 1].createdAt).toISOString()
      : new Date(0).toISOString();
    
    // Slight timeout to ensure layout is complete
    const timeout = setTimeout(() => scrollToBottom("auto"), 50);
    return () => clearTimeout(timeout);
  }, [initialMessages, receiverId]);

  // Polling for new messages
  useEffect(() => {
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
            
            // Scroll to bottom smoothly when a new message is received
            setTimeout(() => scrollToBottom("smooth"), 50);
            return updated;
          });
        }
      } catch (err) {
        console.error("Failed to poll messages:", err);
      }
    }, 4000); // Poll every 4 seconds

    return () => clearInterval(pollInterval);
  }, [receiverId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isSending) return;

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

    // Optimistically update list and scroll immediately
    setMessages((prev) => [...prev, optimisticMessage]);
    setTimeout(() => scrollToBottom("smooth"), 30);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId,
          content: trimmed,
          classCode,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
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
      // Remove the optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div className="teacher-message-panel-header">
        <div>
          <h2>{parentName}</h2>
          <p>{studentNames}</p>
        </div>
      </div>

      <div ref={threadContainerRef} className="teacher-message-thread">
        {error && <div className="form-error teacher-message-error">{error}</div>}
        
        {messages.length === 0 ? (
          <div className="teacher-message-empty">Henüz mesaj yok.</div>
        ) : (
          messages.map((message) => {
            const isMine = message.senderId === userId;
            const isOptimistic = message.id.startsWith("optimistic-");

            return (
              <article
                key={message.id}
                className={`teacher-message-bubble ${isMine ? "mine" : "theirs"} ${isOptimistic ? "opacity-70" : ""}`}
              >
                <strong>{isMine ? "Siz" : message.senderName}</strong>
                <p>{message.content}</p>
                <span>{formatMessageDate(message.createdAt)}</span>
              </article>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="teacher-message-form">
        <textarea
          name="content"
          rows={2}
          value={inputValue}
          placeholder="Cevabınızı yazın..."
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
          }}
        />
        <button type="submit" disabled={isSending || !inputValue.trim()} aria-label="Gönder">
          <Send size={18} />
        </button>
      </form>
    </>
  );
}
