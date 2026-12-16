import { z } from "zod";

export const HomeworkPublishStatusEnum = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const HomeworkStatusEnum = z.enum(["PENDING", "COMPLETED", "NOT_COMPLETED"]);

export const createHomeworkDraftSchema = z.object({
  classCode: z.string().min(1),
  subjectId: z.string().uuid().optional(),
  subjectName: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(3).max(5000),
  dueDate: z.string().min(1), // ISO date string (YYYY-MM-DD)
}).refine((data) => data.subjectId || data.subjectName, {
  message: "Ders seçmeli veya yeni ders adı girmelisiniz.",
  path: ["subjectId"],
});

export const updateHomeworkDraftSchema = z.object({
  subjectId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(3).max(5000).optional(),
  dueDate: z.string().min(1).optional(), // ISO date string
  publishStatus: HomeworkPublishStatusEnum.optional(),
});

export const updateSubmissionSchema = z.object({
  status: HomeworkStatusEnum.optional(),
  grade: z.string().trim().max(32).optional().nullable(),
  feedback: z.string().trim().max(2000).optional().nullable(),
});

export const attachmentMetaSchema = z.object({
  // reserved for future metadata; keep for type-safety
});

