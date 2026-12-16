import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import DeleteHomeworkButton from "./DeleteHomeworkButton";
import HomeworkDueDateForm from "./HomeworkDueDateForm";
import SubmissionList from "./SubmissionList";

type HomeworkDetailsPageProps = {
  params: Promise<{
    classCode: string;
    homeworkId: string;
  }>;
  searchParams?: Promise<{
    view?: string;
    saved?: string;
    savedAt?: string;
  }>;
};

type HomeworkRow = {
  id: string;
  title: string;
  description: string;
  dueDate: Date;
  subjectName: string;
};

type AttachmentRow = {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
};

type SubmissionRow = {
  id: string;
  status: "PENDING" | "COMPLETED" | "NOT_COMPLETED";
  grade: string | null;
  feedback: string | null;
  studentName: string;
};

export default async function HomeworkDetailsPage({
  params,
  searchParams,
}: HomeworkDetailsPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode, homeworkId } = await params;
  const resolvedSearchParams = await searchParams;
  const isEvaluateView = resolvedSearchParams?.view === "evaluate";
  const isDueDateSaved = resolvedSearchParams?.saved === "due-date";
  const savedAt = resolvedSearchParams?.savedAt
    ? new Date(Number(resolvedSearchParams.savedAt))
    : null;
  const savedAtText =
    savedAt && !Number.isNaN(savedAt.getTime())
      ? savedAt.toLocaleTimeString("tr-TR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : null;

  const homeworkResult = await db.query<HomeworkRow>(
    `SELECT h."id", h."title", h."description", h."dueDate", s."name" as "subjectName"
     FROM "Homework" h
     JOIN "Subject" s ON s."id" = h."subjectId"
     JOIN "Teacher" t ON t."id" = h."teacherId"
     WHERE h."id" = $1 AND t."userId" = $2
     LIMIT 1`,
    [homeworkId, user.id]
  );
  const homework = homeworkResult.rows[0] || null;

  if (!homework) return <div>Ödev bulunamadı.</div>;

  const submissions = await db.query<SubmissionRow>(
    `SELECT hs."id", hs."status", hs."grade", hs."feedback", s."name" as "studentName"
     FROM "HomeworkSubmission" hs
     JOIN "Student" s ON s."id" = hs."studentId"
     WHERE hs."homeworkId" = $1
     ORDER BY s."name" ASC`,
    [homework.id]
  );

  const attachments = await db.query<AttachmentRow>(
    `SELECT "id", "originalName", "mimeType", "fileSize"
     FROM "HomeworkAttachment"
     WHERE "homeworkId" = $1
     ORDER BY "createdAt" ASC`,
    [homework.id]
  );

  const initialSubmissions = submissions.rows.map((submission) => ({
    id: submission.id,
    status: submission.status,
    grade: submission.grade,
    feedback: submission.feedback,
    student: {
      name: submission.studentName,
    },
  }));

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const dueDateValue = (() => {
    const date = new Date(homework.dueDate);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  })();
  const returnTo = `/teacher/classes/${classCode}/homeworks/${homework.id}${
    isEvaluateView ? "?view=evaluate" : ""
  }`;

  return (
    <main className="homework-details-page">
      <header className="page-header">
        <div className="homework-detail-header-actions">
          <Link
            href={`/teacher/classes/${classCode}/homeworks`}
            className="homework-back-button"
            aria-label="Geri"
          >
            <ChevronLeft size={22} />
          </Link>
          <DeleteHomeworkButton classCode={classCode} homeworkId={homework.id} />
        </div>
        <h1 className="page-title">{homework.title}</h1>
        <div className="page-header-meta">
          <span className="subject-badge">{homework.subjectName}</span>
          <HomeworkDueDateForm
            classCode={classCode}
            homeworkId={homework.id}
            initialDueDate={dueDateValue}
            returnTo={returnTo}
          />
        </div>
        {isDueDateSaved && (
          <p className="homework-save-feedback">
            Teslim tarihi kaydedildi{savedAtText ? `: ${savedAtText}` : "."}
          </p>
        )}
      </header>

      {isEvaluateView ? (
        <section className="submissions-section">
          <div className="section-header">
            <h2>Öğrenci Teslimleri</h2>
            <span className="submission-count">{initialSubmissions.length} Öğrenci</span>
          </div>

          <SubmissionList homeworkId={homework.id} initialSubmissions={initialSubmissions} />
        </section>
      ) : (
        <>
          <section className="homework-desc-card">
            <h3>Ödev Detayı</h3>
            <p>{homework.description}</p>
          </section>

          <section className="homework-attachments-card">
            <div className="section-header">
              <h2>Ekler</h2>
              <span className="submission-count">{attachments.rows.length} Dosya</span>
            </div>

            {attachments.rows.length === 0 ? (
              <p className="homework-empty-note">Bu ödeve PDF veya fotoğraf eklenmemiş.</p>
            ) : (
              <div className="homework-attachment-grid">
                {attachments.rows.map((attachment) => {
                  const fileUrl = `/api/files/homework-attachments/${attachment.id}?inline=1`;
                  const isImage = attachment.mimeType.startsWith("image/");
                  const isPdf = attachment.mimeType === "application/pdf";

                  return (
                    <article key={attachment.id} className="homework-attachment-card">
                      <div className="homework-attachment-preview">
                        {isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={fileUrl} alt={attachment.originalName} />
                        ) : isPdf ? (
                          <iframe src={fileUrl} title={attachment.originalName} />
                        ) : (
                          <div className="homework-file-fallback">Dosya</div>
                        )}
                      </div>
                      <div className="homework-attachment-info">
                        <strong>{attachment.originalName}</strong>
                        <span>{formatFileSize(attachment.fileSize)}</span>
                      </div>
                      <a
                        className="homework-attachment-open"
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Görüntüle
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
