"use client";

import { useRef, useState } from "react";
import { FileText, Paperclip, Send, X } from "lucide-react";
import { sendTeacherMessageAction } from "./actions";

type TeacherMessageFormProps = {
  classCode: string;
  receiverId: string;
};

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TeacherMessageForm({
  classCode,
  receiverId,
}: TeacherMessageFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputId = `teacher-message-attachment-${receiverId}`;

  return (
    <form action={sendTeacherMessageAction} className="teacher-message-form">
      <input type="hidden" name="classCode" value={classCode} />
      <input type="hidden" name="receiverId" value={receiverId} />

      {selectedFile && (
        <div className="teacher-message-selected-file">
          <FileText size={15} />
          <span title={selectedFile.name}>{selectedFile.name}</span>
          <small>{formatFileSize(selectedFile.size)}</small>
          <button
            type="button"
            aria-label="Seçili dosyayı kaldır"
            onClick={() => {
              setSelectedFile(null);
              if (fileInputRef.current) {
                fileInputRef.current.value = "";
              }
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <textarea name="content" rows={3} placeholder="Cevabınızı yazın" />

      <label
        className="teacher-message-attach"
        htmlFor={fileInputId}
        title={selectedFile ? selectedFile.name : "Fotoğraf veya belge ekle"}
        aria-label="Fotoğraf veya belge ekle"
      >
        <Paperclip size={18} />
        <span>{selectedFile ? "Değiştir" : "Dosya"}</span>
        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          name="attachment"
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
        />
      </label>

      <button type="submit" aria-label="Gönder">
        <Send size={18} />
        <span>Gönder</span>
      </button>
    </form>
  );
}
