CREATE TABLE IF NOT EXISTS "MenuEntry" (
  "id" TEXT PRIMARY KEY,
  "classroomId" TEXT NOT NULL REFERENCES "Classroom"("id") ON DELETE CASCADE,
  "menuDate" DATE NOT NULL DEFAULT CURRENT_DATE,
  "menuTitle" TEXT NOT NULL DEFAULT 'Günün Menüsü',
  "label" TEXT NOT NULL,
  "value" TEXT NOT NULL DEFAULT '',
  "position" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "MenuEntry"
  ADD COLUMN IF NOT EXISTS "menuDate" DATE NOT NULL DEFAULT CURRENT_DATE;

ALTER TABLE "MenuEntry"
  ADD COLUMN IF NOT EXISTS "menuTitle" TEXT NOT NULL DEFAULT 'Günün Menüsü';

UPDATE "MenuEntry"
SET "menuDate" = CURRENT_DATE
WHERE "menuDate" IS NULL;

UPDATE "MenuEntry"
SET "menuTitle" = 'Günün Menüsü'
WHERE "menuTitle" IS NULL OR BTRIM("menuTitle") = '';

DROP INDEX IF EXISTS "MenuEntry_classroomId_position_idx";

CREATE INDEX IF NOT EXISTS "MenuEntry_classroomId_menuDate_position_idx"
  ON "MenuEntry" ("classroomId", "menuDate", "position");
