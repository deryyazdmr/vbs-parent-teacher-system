"use client";

import { Trash2 } from "lucide-react";
import { deleteHomeworkAction } from "./actions";

type DeleteHomeworkButtonProps = {
  classCode: string;
  homeworkId: string;
};

export default function DeleteHomeworkButton({
  classCode,
  homeworkId,
}: DeleteHomeworkButtonProps) {
  const deleteAction = deleteHomeworkAction.bind(null, classCode, homeworkId);

  return (
    <form
      action={deleteAction}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          "Bu ödev, öğrenci teslim durumları ve ekli dosyaları silinecek. Emin misiniz?"
        );
        if (!confirmed) event.preventDefault();
      }}
    >
      <button type="submit" className="homework-delete-button">
        <Trash2 size={17} />
        <span>Ödevi Sil</span>
      </button>
    </form>
  );
}
