import type { Pool, PoolClient } from "pg";
import { dateStringToPrismaDate, normalizeDateString } from "@/lib/dateOnly";

export const ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "LATE"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export type AttendanceRecordInput = {
  studentId: string;
  status: AttendanceStatus;
};

function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return (
    typeof value === "string" &&
    (ATTENDANCE_STATUSES as readonly string[]).includes(value)
  );
}

/**
 * Parses a YYYY-MM-DD string and rejects impossible calendar dates
 * such as 2026-02-31.
 */
export function parseAttendanceDate(dateStr: unknown): Date {
  if (typeof dateStr !== "string") {
    throw new Error("Geçersiz tarih.");
  }

  const normalized = normalizeDateString(dateStr);
  const date = dateStringToPrismaDate(normalized);
  const [year, month, day] = normalized.split("-").map(Number);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error("Geçersiz tarih.");
  }

  return date;
}

/**
 * Validates the shape of client-supplied attendance records: known
 * statuses only, no empty or duplicate student ids.
 */
export function parseAttendanceRecords(records: unknown): AttendanceRecordInput[] {
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("Kaydedilecek yoklama kaydı yok.");
  }

  const seen = new Set<string>();

  return records.map((record) => {
    const studentId = (record as { studentId?: unknown })?.studentId;
    const status = (record as { status?: unknown })?.status;

    if (typeof studentId !== "string" || studentId.length === 0) {
      throw new Error("Geçersiz öğrenci.");
    }
    if (seen.has(studentId)) {
      throw new Error("Aynı öğrenci birden fazla kez gönderildi.");
    }
    if (!isAttendanceStatus(status)) {
      throw new Error("Geçersiz yoklama durumu.");
    }

    seen.add(studentId);
    return { studentId, status };
  });
}

/**
 * Throws unless every student id belongs to the given classroom.
 */
export async function assertStudentsInClassroom(
  queryable: Pick<Pool | PoolClient, "query">,
  classroomId: string,
  studentIds: string[]
) {
  const result = await queryable.query<{ count: string }>(
    `SELECT COUNT(*)::text AS "count"
     FROM "Student"
     WHERE "classroomId" = $1 AND "id" = ANY($2::text[])`,
    [classroomId, studentIds]
  );

  if (Number(result.rows[0]?.count ?? 0) !== studentIds.length) {
    throw new Error("Öğrencilerden en az biri bu sınıfa ait değil.");
  }
}
