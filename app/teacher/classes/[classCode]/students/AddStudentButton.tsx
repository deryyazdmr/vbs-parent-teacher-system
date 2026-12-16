"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import AddStudentModal from "./AddStudentModal";

type AddStudentButtonProps = {
  classCode: string;
};

export default function AddStudentButton({ classCode }: AddStudentButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="teacher-add-btn-small"
        aria-label="Öğrenci Ekle"
        title="Öğrenci Ekle"
      >
        <Plus size={20} />
      </button>

      <AddStudentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        classCode={classCode}
      />
    </>
  );
}
