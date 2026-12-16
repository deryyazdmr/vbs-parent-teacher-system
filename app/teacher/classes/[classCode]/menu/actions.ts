"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureMenuSchema } from "@/lib/services/menu";

type MenuActionState = {
  ok: boolean;
  message: string;
};

type TeacherClassRow = {
  classroomId: string;
};

type MenuPayloadEntry = {
  id: string;
  date: string;
  title: string;
  label: string;
  value: string;
  position: number;
};

async function getTeacherClassroom(classCode: string, userId: string) {
  const result = await db.query<TeacherClassRow>(
    `SELECT c."id" as "classroomId"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodeURIComponent(classCode), userId]
  );

  return result.rows[0] ?? null;
}

export async function saveMenuEntriesAction(
  _previousState: MenuActionState,
  formData: FormData
): Promise<MenuActionState> {
  await ensureMenuSchema();
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const payload = String(formData.get("payload") || "").trim();

  if (!classCode || !payload) {
    return { ok: false, message: "Menü verisi eksik." };
  }

  const classroom = await getTeacherClassroom(classCode, user.id);

  if (!classroom) {
    return { ok: false, message: "Sınıf bulunamadı." };
  }

  let entries: MenuPayloadEntry[] = [];

  try {
    const parsed = JSON.parse(payload) as MenuPayloadEntry[];
    entries = parsed
      .map((entry) => ({
        id: String(entry.id || "").trim(),
        date: String(entry.date || "").trim(),
        title: String(entry.title || "Günün Menüsü").trim() || "Günün Menüsü",
        label: String(entry.label || "").trim(),
        value: String(entry.value || "").trim(),
        position: Number.isFinite(Number(entry.position)) ? Number(entry.position) : 0,
      }))
      .filter((entry) => entry.label && entry.date);
  } catch {
    return { ok: false, message: "Menü verisi okunamadı." };
  }

  const client = await db.pool.connect();

  try {
    await client.query("BEGIN");

    const existingResult = await client.query<{ id: string }>(
      `SELECT "id"
       FROM "MenuEntry"
       WHERE "classroomId" = $1`,
      [classroom.classroomId]
    );

    const existingIds = new Set(existingResult.rows.map((row) => row.id));
    const keptIds = new Set<string>();

    for (const entry of entries) {
      if (existingIds.has(entry.id)) {
        keptIds.add(entry.id);
        await client.query(
          `UPDATE "MenuEntry"
           SET "menuDate" = $1, "menuTitle" = $2, "label" = $3, "value" = $4, "position" = $5, "updatedAt" = NOW()
           WHERE "id" = $6 AND "classroomId" = $7`,
          [
            entry.date,
            entry.title,
            entry.label,
            entry.value,
            entry.position,
            entry.id,
            classroom.classroomId,
          ]
        );
      } else {
        const newId = crypto.randomUUID();
        keptIds.add(newId);
        await client.query(
          `INSERT INTO "MenuEntry" ("id", "classroomId", "menuDate", "menuTitle", "label", "value", "position", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
          [
            newId,
            classroom.classroomId,
            entry.date,
            entry.title,
            entry.label,
            entry.value,
            entry.position,
          ]
        );
      }
    }

    const idsToDelete = [...existingIds].filter((id) => !keptIds.has(id));

    if (idsToDelete.length > 0) {
      await client.query(
        `DELETE FROM "MenuEntry"
         WHERE "classroomId" = $1 AND "id" = ANY($2::text[])`,
        [classroom.classroomId, idsToDelete]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Menu save failed:", error);
    return { ok: false, message: "Menü kaydedilemedi." };
  } finally {
    client.release();
  }

  revalidatePath(`/teacher/classes/${classCode}/menu`);
  revalidatePath(`/teacher/classes/${classCode}`);

  return { ok: true, message: "Menü kaydedildi." };
}
