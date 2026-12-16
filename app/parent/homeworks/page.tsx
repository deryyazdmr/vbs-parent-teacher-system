import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getParentStudents } from "@/lib/services/parents/students";
import ParentHomeworksClient, { ParentHomeworkItem } from "./ParentHomeworksClient";

type ParentHomeworksPageProps = {
  searchParams?: Promise<{
    studentId?: string;
  }>;
};

type HomeworkRow = {
  submissionId: string | null;
  status: "PENDING" | "COMPLETED" | "NOT_COMPLETED";
  grade: string | null;
  feedback: string | null;
  homeworkId: string;
  homeworkTitle: string;
  homeworkDescription: string;
  dueDate: Date;
  subjectName: string;
};

type AttachmentRow = {
  id: string;
  homeworkId: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
};

function toDateString(date: Date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default async function ParentHomeworksPage({
  searchParams,
}: ParentHomeworksPageProps) {
  const user = await requireAuth("PARENT");
  const params = searchParams ? await searchParams : {};
  const students = await getParentStudents(user.id);

  if (students.length === 0) {
    return <div>Öğrenci kaydı bulunamadı.</div>;
  }

  const selectedStudent =
    students.find((student) => student.id === params.studentId) ?? students[0];

  const homeworksResult = selectedStudent.classroomId
    ? await db.query<HomeworkRow>(
        `SELECT hs."id" as "submissionId",
            COALESCE(hs."status", 'PENDING') as "status",
            hs."grade", hs."feedback",
            h."id" as "homeworkId", h."title" as "homeworkTitle",
            h."description" as "homeworkDescription", h."dueDate",
            sub."name" as "subjectName"
         FROM "Homework" h
         JOIN "Subject" sub ON sub."id" = h."subjectId"
         LEFT JOIN "HomeworkSubmission" hs
           ON hs."homeworkId" = h."id" AND hs."studentId" = $2
         WHERE h."classroomId" = $1
           AND h."publishStatus" = 'PUBLISHED'
         ORDER BY h."dueDate" ASC`,
        [selectedStudent.classroomId, selectedStudent.id]
      )
    : { rows: [] as HomeworkRow[] };

  const homeworkIds = homeworksResult.rows.map((homework) => homework.homeworkId);
  const attachments =
    homeworkIds.length > 0
      ? await db.query<AttachmentRow>(
          `SELECT "id", "homeworkId", "originalName", "mimeType", "fileSize"
           FROM "HomeworkAttachment"
           WHERE "homeworkId" = ANY($1::text[])
           ORDER BY "createdAt" ASC`,
          [homeworkIds]
        )
      : { rows: [] as AttachmentRow[] };

  const homeworks: ParentHomeworkItem[] = homeworksResult.rows.map((homework) => ({
    id: homework.submissionId ?? homework.homeworkId,
    homeworkId: homework.homeworkId,
    title: homework.homeworkTitle,
    description: homework.homeworkDescription,
    dueDate: toDateString(homework.dueDate),
    subjectName: homework.subjectName,
    status: homework.status,
    grade: homework.grade,
    feedback: homework.feedback,
    attachments: attachments.rows
      .filter((attachment) => attachment.homeworkId === homework.homeworkId)
      .map((attachment) => ({
        id: attachment.id,
        originalName: attachment.originalName,
        mimeType: attachment.mimeType,
        fileSize: attachment.fileSize,
      })),
  }));

  return (
    <ParentHomeworksClient
      activeStudentId={selectedStudent.id}
      studentName={selectedStudent.name}
      classroomName={selectedStudent.classroomName ?? "Sınıf atanmadı"}
      homeworks={homeworks}
    />
  );
}
