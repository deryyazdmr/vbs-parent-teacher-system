import crypto from "crypto";
import { dateStringToPrismaDate, dateToDateString, getTodayDateString } from "@/lib/dateOnly";
import { db } from "@/lib/db";

export type MenuEntry = {
  id: string;
  menuDate: Date;
  menuTitle: string;
  label: string;
  value: string;
  position: number;
};

export type MenuDay = {
  date: string;
  title: string;
  entries: Array<{
    id: string;
    label: string;
    value: string;
    position: number;
  }>;
};

export const defaultMenuLabels = ["Çorba", "Ana Yemek", "Tatlı"];

let menuSchemaReadyPromise: Promise<void> | null = null;

export async function ensureMenuSchema(): Promise<void> {
  if (!menuSchemaReadyPromise) {
    menuSchemaReadyPromise = (async () => {
      await db.query(
        `CREATE TABLE IF NOT EXISTS "MenuEntry" (
          "id" TEXT PRIMARY KEY,
          "classroomId" TEXT NOT NULL REFERENCES "Classroom"("id") ON DELETE CASCADE,
          "menuDate" DATE NOT NULL DEFAULT CURRENT_DATE,
          "menuTitle" TEXT NOT NULL DEFAULT 'Günün Menüsü',
          "label" TEXT NOT NULL,
          "value" TEXT NOT NULL DEFAULT '',
          "position" INTEGER NOT NULL DEFAULT 0,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`
      );
      await db.query(
        `ALTER TABLE "MenuEntry"
         ADD COLUMN IF NOT EXISTS "menuDate" DATE NOT NULL DEFAULT CURRENT_DATE`
      );
      await db.query(
        `ALTER TABLE "MenuEntry"
         ADD COLUMN IF NOT EXISTS "menuTitle" TEXT NOT NULL DEFAULT 'Günün Menüsü'`
      );
      await db.query(
        `UPDATE "MenuEntry"
         SET "menuDate" = CURRENT_DATE
         WHERE "menuDate" IS NULL`
      );
      await db.query(
        `UPDATE "MenuEntry"
         SET "menuTitle" = 'Günün Menüsü'
         WHERE "menuTitle" IS NULL OR BTRIM("menuTitle") = ''`
      );
      await db.query(
        `CREATE INDEX IF NOT EXISTS "MenuEntry_classroomId_menuDate_position_idx"
         ON "MenuEntry" ("classroomId", "menuDate", "position")`
      );
    })().catch((error) => {
      menuSchemaReadyPromise = null;
      throw error;
    });
  }

  await menuSchemaReadyPromise;
}

export async function ensureMenuDayEntries(
  classroomId: string,
  dateString: string
): Promise<MenuEntry[]> {
  await ensureMenuSchema();
  const menuDate = dateStringToPrismaDate(dateString);

  const existingEntries = await db.query<MenuEntry>(
    `SELECT "id", "menuDate", "menuTitle", "label", "value", "position"
     FROM "MenuEntry"
     WHERE "classroomId" = $1 AND "menuDate" = $2
     ORDER BY "position" ASC, "createdAt" ASC`,
    [classroomId, menuDate]
  );

  if (existingEntries.rows.length > 0) {
    return existingEntries.rows;
  }

  const insertedEntries: MenuEntry[] = [];

  for (const [index, label] of defaultMenuLabels.entries()) {
    const result = await db.query<MenuEntry>(
      `INSERT INTO "MenuEntry" ("id", "classroomId", "menuDate", "menuTitle", "label", "value", "position", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
       RETURNING "id", "menuDate", "menuTitle", "label", "value", "position"`,
      [crypto.randomUUID(), classroomId, menuDate, "Günün Menüsü", label, "", index]
    );

    insertedEntries.push(result.rows[0]);
  }

  return insertedEntries;
}

export async function getClassMenuDays(classroomId: string): Promise<MenuDay[]> {
  await ensureMenuSchema();
  const today = getTodayDateString();
  await db.query(
    `DELETE FROM "MenuEntry"
     WHERE "classroomId" = $1 AND "menuDate" < $2`,
    [classroomId, today]
  );
  await ensureMenuDayEntries(classroomId, getTodayDateString());

  const result = await db.query<MenuEntry>(
    `SELECT "id", "menuDate", "menuTitle", "label", "value", "position"
     FROM "MenuEntry"
     WHERE "classroomId" = $1 AND "menuDate" >= $2
     ORDER BY "menuDate" ASC, "position" ASC, "createdAt" ASC`,
    [classroomId, today]
  );

  const dayMap = new Map<string, MenuDay>();

  for (const row of result.rows) {
    const date = dateToDateString(row.menuDate);
    const day = dayMap.get(date) ?? { date, title: row.menuTitle || "Günün Menüsü", entries: [] };
    day.entries.push({
      id: row.id,
      label: row.label,
      value: row.value,
      position: row.position,
    });
    dayMap.set(date, day);
  }

  return [...dayMap.values()];
}
