ALTER TABLE "Notification"
  ADD COLUMN IF NOT EXISTS "studentId" TEXT;

CREATE INDEX IF NOT EXISTS "Notification_recipientUserId_studentId_createdAt_idx"
  ON "Notification"("recipientUserId", "studentId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Notification_studentId_fkey'
  ) THEN
    ALTER TABLE "Notification"
      ADD CONSTRAINT "Notification_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "Student"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

UPDATE "Notification"
SET "studentId" = substring("href" from 'studentId=([^&]+)')
WHERE "studentId" IS NULL
  AND "href" LIKE '%studentId=%';
