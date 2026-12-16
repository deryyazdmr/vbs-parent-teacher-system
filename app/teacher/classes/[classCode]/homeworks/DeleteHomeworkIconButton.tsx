"use client";

import { useState, useRef } from "react";
import { Trash2 } from "lucide-react";
import { deleteHomeworkAction } from "./[homeworkId]/actions";
import ConfirmModal from "@/components/ConfirmModal";

type DeleteHomeworkIconButtonProps = {
  classCode: string;
  homeworkId: string;
  homeworkTitle: string;
};

export default function DeleteHomeworkIconButton({
  classCode,
  homeworkId,
  homeworkTitle,
}: DeleteHomeworkIconButtonProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const deleteAction = deleteHomeworkAction.bind(null, classCode, homeworkId);

  const handleConfirm = () => {
    if (formRef.current) {
      formRef.current.requestSubmit();
    }
  };

  return (
    <>
      <form
        ref={formRef}
        action={deleteAction}
        className="homework-card-delete-form"
        onSubmit={(e) => {
          if (!isConfirmOpen) {
            e.preventDefault();
            setIsConfirmOpen(true);
          }
        }}
      >
        <button 
          type="button" 
          onClick={() => setIsConfirmOpen(true)}
          className="homework-card-delete" 
          aria-label="Ödevi sil"
        >
          <Trash2 size={18} />
        </button>
      </form>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirm}
        title="Ödevi Sil"
        description={`"${homeworkTitle}" ödevi, teslim durumları ve ekli dosyaları kalıcı olarak silinecek. Emin misiniz?`}
        confirmText="Evet, Sil"
        cancelText="Vazgeç"
        variant="danger"
      />
    </>
  );
}
