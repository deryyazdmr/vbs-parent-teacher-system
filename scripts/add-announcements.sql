CREATE TABLE IF NOT EXISTS "Announcement" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "classroomId" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Announcement_classroomId_createdAt_idx"
  ON "Announcement"("classroomId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Announcement_classroomId_fkey'
  ) THEN
    ALTER TABLE "Announcement"
      ADD CONSTRAINT "Announcement_classroomId_fkey"
      FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Announcement_teacherId_fkey'
  ) THEN
    ALTER TABLE "Announcement"
      ADD CONSTRAINT "Announcement_teacherId_fkey"
      FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
