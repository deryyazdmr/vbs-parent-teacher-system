"use client";

import { useState, useRef } from "react";
import { Trash2 } from "lucide-react";
import { deleteStudentAction } from "./actions";
import ConfirmModal from "@/components/ConfirmModal";

type DeleteStudentButtonProps = {
  studentId: string;
  studentName: string;
  classCode: string;
};

export default function DeleteStudentButton({
  studentId,
  studentName,
  classCode,
}: DeleteStudentButtonProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const handleConfirm = () => {
    if (formRef.current) {
      formRef.current.requestSubmit();
    }
  };

  return (
    <>
      <form
        ref={formRef}
        action={deleteStudentAction}
        onSubmit={(e) => {
          // If we haven't confirmed yet, prevent submission and open modal
          if (!isConfirmOpen) {
            e.preventDefault();
            setIsConfirmOpen(true);
          }
        }}
      >
        <input type="hidden" name="studentId" value={studentId} />
        <input type="hidden" name="classCode" value={classCode} />
        <button 
          type="button" 
          onClick={() => setIsConfirmOpen(true)}
          className="teacher-delete-student-btn" 
          aria-label="Öğrenciyi Sil"
        >
          <Trash2 size={18} />
        </button>
      </form>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirm}
        title="Öğrenciyi Sil"
        description={`"${studentName}" isimli öğrenciyi ve tüm verilerini (yoklama, ödev teslimleri vb.) silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Evet, Sil"
        cancelText="Vazgeç"
        variant="danger"
      />
    </>
  );
}
