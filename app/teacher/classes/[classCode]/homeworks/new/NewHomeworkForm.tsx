"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Calendar, CloudUpload, FileText, Image as ImageIcon, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import styles from "./NewHomeworkForm.module.css";

const formSchema = z.object({
  subjectId: z.string().optional(),
  subjectName: z.string().trim().optional(),
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(120),
  description: z.string().trim().min(3, "Açıklama en az 3 karakter olmalı.").max(5000),
  dueDate: z.string().min(1, "Son teslim tarihini seçmelisiniz."),
}).refine((data) => (data.subjectId && data.subjectId !== "__custom") || data.subjectName?.trim(), {
  message: "Ders seçmeli veya yeni ders adı girmelisiniz.",
  path: ["subjectId"],
});

type FormValues = z.infer<typeof formSchema>;

type Subject = { id: string; name: string };

type Props = {
  classCode: string;
  classroomName: string;
  subjects: Subject[];
  classroomId: string;
};

type UploadItem = {
  id: string;
  file: File;
  status: "queued" | "uploading" | "done" | "error";
  attachmentId?: string;
  error?: string;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

function fileIcon(file: File) {
  if (file.type.startsWith("image/")) return <ImageIcon size={18} />;
  return <FileText size={18} />;
}

export default function NewHomeworkForm({ classCode, classroomName, subjects }: Props) {
  const [homeworkId, setHomeworkId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const submittingRef = useRef(false);
  const publishingRef = useRef(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      subjectId: subjects[0]?.id ?? "",
      subjectName: "",
      title: "",
      description: "",
      dueDate: "",
    },
  });

  const watched = watch();

  useEffect(() => {
    setIsDirty(true);
  }, [watched.subjectId, watched.subjectName, watched.title, watched.description, watched.dueDate]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const attachmentCount = useMemo(() => uploads.filter((u) => u.status === "done").length, [uploads]);
  const queuedAttachmentCount = useMemo(() => uploads.filter((u) => u.status === "queued").length, [uploads]);

  const queueFiles = (files: FileList | File[]) => {
    const arr = Array.from(files);
    setUploads((prev) => [
      ...prev,
      ...arr.map((file) => ({
        id: crypto.randomUUID(),
        file,
        status: "queued" as const,
      })),
    ]);
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const uploadQueued = async (hwId: string) => {
    const queuedUploads = uploads.filter((item) => item.status === "queued");
    for (const item of queuedUploads) {
      setUploads((prev) => prev.map((u) => (u.id === item.id ? { ...u, status: "uploading" } : u)));
      try {
        const fd = new FormData();
        fd.append("file", item.file);
        const res = await fetch(`/api/teacher/homeworks/${hwId}/attachments`, { method: "POST", body: fd });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || "Yükleme başarısız.");
        }
        const body = await res.json();
        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id ? { ...u, status: "done", attachmentId: body.attachmentId } : u
          )
        );
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Yükleme başarısız.";
        setUploads((prev) => prev.map((u) => (u.id === item.id ? { ...u, status: "error", error: msg } : u)));
      }
    }
  };

  const onSubmit = async (values: FormValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      if (homeworkId) {
        await uploadQueued(homeworkId);
        setIsDirty(false);
        return;
      }

      // Create draft first
      const res = await fetch(`/api/teacher/classes/${encodeURIComponent(classCode)}/homeworks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          subjectId: values.subjectId === "__custom" ? undefined : values.subjectId,
          subjectName: values.subjectId === "__custom" ? values.subjectName?.trim() : undefined,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error === "validation" ? "Form alanlarını kontrol edin." : "Kayıt başarısız.");
      }

      const body = await res.json();
      const hwId = body.homeworkId as string;
      setHomeworkId(hwId);

      // Upload attachments (if any)
      await uploadQueued(hwId);

      setIsDirty(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bir hata oluştu.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const publish = async () => {
    if (!homeworkId) return;
    if (publishingRef.current) return;
    publishingRef.current = true;
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch(`/api/teacher/homeworks/${homeworkId}/publish`, { method: "POST" });
      if (!res.ok) throw new Error("Yayınlama başarısız.");
      window.location.href = `/teacher/classes/${encodeURIComponent(classCode)}/homeworks`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yayınlama başarısız.");
    } finally {
      publishingRef.current = false;
      setPublishing(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <Link className={styles.back} href={`/teacher/classes/${classCode}/homeworks`} aria-label="Geri">
            <ArrowLeft size={18} />
            <span>Vazgeç</span>
          </Link>

          <div className={styles.titleWrap}>
            <h1 className={styles.title}>Yeni Ödev Oluştur</h1>
            <p className={styles.subtitle}>Ders seçin, ödev detaylarını girin ve isterseniz dosya/fotoğraf ekleyin.</p>
          </div>
        </header>

        {error && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            {error}
          </div>
        )}

        <div className={styles.grid}>
          <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
            <section className={styles.card}>
              <div className={styles.cardHead}>
                <h2>Temel Bilgiler</h2>
                <p>Ödevin hangi derse ait olduğunu ve temel detaylarını belirtin.</p>
              </div>

              <div className={styles.fieldsGrid}>
                <div className={styles.field}>
                  <label className={styles.label}>Ders</label>
                  <select className={styles.input} {...register("subjectId")}>
                    <option value="">Ders seçin...</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                    <option value="__custom">Yeni ders adı yaz...</option>
                  </select>
                  {errors.subjectId && <span className={styles.error}>{errors.subjectId.message}</span>}
                </div>

                {watched.subjectId === "__custom" && (
                  <div className={styles.field}>
                    <label className={styles.label}>Yeni ders adı</label>
                    <input
                      className={styles.input}
                      placeholder="Örn: Görsel Sanatlar"
                      {...register("subjectName")}
                    />
                  </div>
                )}

                <div className={styles.field}>
                  <label className={styles.label}>Son teslim tarihi</label>
                  <div className={styles.inputIcon}>
                    <Calendar size={18} />
                    <input type="date" className={styles.input} {...register("dueDate")} />
                  </div>
                  {errors.dueDate && <span className={styles.error}>{errors.dueDate.message}</span>}
                </div>

                <div className={`${styles.field} ${styles.span2}`}>
                  <label className={styles.label}>Başlık</label>
                  <input
                    className={styles.input}
                    placeholder="Örn: Matematik – Toplama işlemi (Sayfa 45)"
                    {...register("title")}
                  />
                  {errors.title && <span className={styles.error}>{errors.title.message}</span>}
                </div>

                <div className={`${styles.field} ${styles.span2}`}>
                  <label className={styles.label}>Açıklama / Detaylar</label>
                  <textarea
                    className={`${styles.input} ${styles.textarea}`}
                    placeholder="Ödev adımlarını, istenenleri ve dikkat edilmesi gerekenleri yazın..."
                    rows={6}
                    {...register("description")}
                  />
                  {errors.description && <span className={styles.error}>{errors.description.message}</span>}
                </div>
              </div>
            </section>

            <section className={styles.card}>
              <div className={styles.cardHead}>
                <h2>Ek Dosyalar</h2>
                <p>PDF, DOCX, JPG/PNG gibi dosyaları sürükleyip bırakabilirsiniz.</p>
              </div>

              <div
                className={styles.dropzone}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length) queueFiles(e.dataTransfer.files);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Dosya yükleme alanı"
              >
                <div className={styles.dropzoneIcon}>
                  <CloudUpload size={22} />
                </div>
                <div className={styles.dropzoneText}>
                  <strong>Sürükle & bırak</strong>
                  <p>veya bilgisayardan seç</p>
                </div>
                <button
                  type="button"
                  className={styles.fileButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  Dosya Seç
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className={styles.fileInput}
                  onChange={(e) => {
                    if (e.target.files?.length) queueFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>

              {uploads.length > 0 && (
                <div className={styles.uploadList}>
                  {uploads.map((u) => (
                    <div
                      key={u.id}
                      className={`${styles.uploadItem} ${
                        u.status === "done" ? styles.uploadDone : u.status === "error" ? styles.uploadError : ""
                      }`}
                    >
                      <div className={styles.uploadLeft}>
                        <span className={styles.uploadIcon}>{fileIcon(u.file)}</span>
                        <div className={styles.uploadMeta}>
                          <div className={styles.uploadName}>{u.file.name}</div>
                          <div className={styles.uploadSize}>{formatBytes(u.file.size)}</div>
                          {u.error && <div className={styles.uploadErr}>{u.error}</div>}
                        </div>
                      </div>

                      <div className={styles.uploadActions}>
                        {u.status === "uploading" && <Loader2 className={styles.spin} size={18} />}
                        {u.status !== "uploading" && (
                          <button type="button" className={styles.iconButton} onClick={() => removeUpload(u.id)} title="Sil">
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className={styles.driveHint}>
                <button type="button" className={styles.secondaryButton} disabled title="Bu özellik yakında eklenecek">
                  Drive’dan seç (yakında)
                </button>
              </div>
            </section>

            <div className={styles.actionsRow}>
              <button
                className={styles.primaryButton}
                type="submit"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className={styles.spin} size={18} /> Kaydediliyor...
                  </>
                ) : homeworkId ? (
                  queuedAttachmentCount > 0 ? "Yeni ekleri yükle" : "Taslak kaydedildi"
                ) : (
                  "Taslak oluştur ve ekleri yükle"
                )}
              </button>

              <button
                className={`${styles.primaryButton} ${styles.publishButton}`}
                type="button"
                onClick={publish}
                disabled={!homeworkId || publishing}
                title={!homeworkId ? "Önce taslak oluşturun." : "Yayınla"}
              >
                {publishing ? (
                  <>
                    <Loader2 className={styles.spin} size={18} /> Yayınlanıyor...
                  </>
                ) : (
                  "Ödevi Yayınla"
                )}
              </button>
            </div>
          </form>

          <aside className={styles.side}>
            <section className={`${styles.card} ${styles.sticky}`}>
              <div className={styles.cardHead}>
                <h2>Özet</h2>
                <p>Bu ödev {classroomName} sınıfına yayınlanacak.</p>
              </div>

              <div className={styles.summary}>
                <div className={styles.summaryRow}>
                  <span>Sınıf</span>
                  <strong>{classroomName}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Son tarih</span>
                  <strong>{watched.dueDate || "—"}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Ek sayısı</span>
                  <strong>{attachmentCount}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Durum</span>
                  <strong>{homeworkId ? "Taslak hazır" : "Taslak yok"}</strong>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

