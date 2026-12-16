CREATE TABLE IF NOT EXISTS "StudentSubjectAverage" (
  "id" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "average" DECIMAL(5, 2) NOT NULL,
  "gradedCount" INTEGER NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StudentSubjectAverage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StudentSubjectAverage_studentId_subjectId_key"
  ON "StudentSubjectAverage"("studentId", "subjectId");

CREATE INDEX IF NOT EXISTS "StudentSubjectAverage_studentId_idx"
  ON "StudentSubjectAverage"("studentId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StudentSubjectAverage_studentId_fkey'
  ) THEN
    ALTER TABLE "StudentSubjectAverage"
      ADD CONSTRAINT "StudentSubjectAverage_studentId_fkey"
      FOREIGN KEY ("studentId") REFERENCES "Student"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StudentSubjectAverage_subjectId_fkey'
  ) THEN
    ALTER TABLE "StudentSubjectAverage"
      ADD CONSTRAINT "StudentSubjectAverage_subjectId_fkey"
      FOREIGN KEY ("subjectId") REFERENCES "Subject"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "StudentSubjectAverage" ("id", "studentId", "subjectId", "average", "gradedCount", "updatedAt")
SELECT
  md5(random()::text || clock_timestamp()::text),
  "studentId",
  "subjectId",
  ROUND(AVG("gradeValue")::numeric, 2),
  COUNT(*)::integer,
  NOW()
FROM (
  SELECT
    hs."studentId",
    h."subjectId",
    REPLACE(BTRIM(hs."grade"), ',', '.')::numeric AS "gradeValue"
  FROM "HomeworkSubmission" hs
  JOIN "Homework" h ON h."id" = hs."homeworkId"
  WHERE hs."grade" IS NOT NULL
    AND REPLACE(BTRIM(hs."grade"), ',', '.') ~ '^[0-9]+(\.[0-9]+)?$'
) numeric_grades
GROUP BY "studentId", "subjectId"
ON CONFLICT ("studentId", "subjectId") DO UPDATE
SET "average" = EXCLUDED."average",
    "gradedCount" = EXCLUDED."gradedCount",
    "updatedAt" = NOW();
