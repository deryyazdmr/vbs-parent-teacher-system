"use server";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { redirect } from "next/navigation";
import { getJoinCodeLookupCandidates, normalizeJoinCode } from "@/lib/classroom-format";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { toDisplayName } from "@/lib/format";

async function getOrCreateDefaultSchool() {
  const result = await db.query(
    `SELECT "id", "name" FROM "School" ORDER BY "createdAt" ASC LIMIT 1`
  );

  if (result.rows.length > 0) {
    return result.rows[0];
  }

  const insertResult = await db.query(
    `INSERT INTO "School" ("id", "name", "createdAt")
     VALUES ($1, $2, NOW())
     RETURNING "id", "name"`,
    [crypto.randomUUID(), "Okul İletişim"]
  );

  return insertResult.rows[0];
}

type ClassroomLookupRow = {
  id: string;
  code: string;
  schoolId: string;
  teacherId: string | null;
};

function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

function isNextRedirectError(error: unknown) {
  return (
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

export async function loginAction(formData: FormData) {
  const identifier = String(formData.get("identifier") || "").trim();
  const password = String(formData.get("password") || "");
  const expectedRole = String(formData.get("expectedRole") || "");
  
  const normalizedPhone = normalizePhone(identifier);
  
  const loginPath =
    expectedRole === "TEACHER"
      ? "/login/teacher"
      : expectedRole === "PARENT"
        ? "/login/parent"
        : "/login";

  if (!identifier || !password) {
    redirect(`${loginPath}?error=missing-fields`);
  }

  // Build dynamic WHERE for email or phone
  const params: string[] = [identifier.toLowerCase(), identifier];
  let phoneClause = "";
  if (normalizedPhone) {
    phoneClause = ` OR u."phone" = $3`;
    params.push(normalizedPhone);
  }

  const userResult = await db.query(
    `SELECT u."id", u."name", u."email", u."phone", u."passwordHash", u."role", u."isActive", u."schoolId"
     FROM "User" u
     WHERE u."email" = $1 OR u."phone" = $2${phoneClause}
     LIMIT 1`,
    params
  );

  const user = userResult.rows[0] || null;

  if (!user || !user.isActive) {
    redirect(`${loginPath}?error=user-not-found`);
  }

  // Precise role check
  if (expectedRole && user.role !== expectedRole) {
    redirect(`${loginPath}?error=wrong-role`);
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);

  if (!isValid) {
    redirect(`${loginPath}?error=invalid-password`);
  }

  await createSession(user.id);

  // Smart Redirection
  if (user.role === "PARENT") {
    redirect("/parent/dashboard");
  }

  if (user.role === "TEACHER") {
    redirect("/teacher/dashboard");
  }

  redirect("/");
}

export async function registerTeacherAction(formData: FormData) {
  const name = toDisplayName(String(formData.get("name") || ""));
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!name || !email || !password) {
    redirect("/login/teacher/register?error=missing-fields");
  }

  if (password.length < 6) {
    redirect("/login/teacher/register?error=weak-password");
  }

  try {
    const existingUser = await db.query(
      `SELECT "id" FROM "User" WHERE "email" = $1`,
      [email]
    );

    if (existingUser.rows.length > 0) {
      redirect("/login/teacher/register?error=email-exists");
    }

    const school = await getOrCreateDefaultSchool();
    const passwordHash = await bcrypt.hash(password, 10);
    const userId = crypto.randomUUID();
    const teacherId = crypto.randomUUID();

    // Transaction: create User + Teacher
    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");

      const userResult = await client.query(
        `INSERT INTO "User" ("id", "name", "email", "passwordHash", "role", "schoolId", "isActive", "createdAt")
         VALUES ($1, $2, $3, $4, 'TEACHER', $5, true, NOW())
         RETURNING "id"`,
        [userId, name, email, passwordHash, school.id]
      );

      const createdUserId = userResult.rows[0].id;

      await client.query(
        `INSERT INTO "Teacher" ("id", "userId", "name", "email", "passwordHash")
         VALUES ($1, $2, $3, $4, $5)`,
        [teacherId, createdUserId, name, email, passwordHash]
      );

      await client.query("COMMIT");

      await createSession(createdUserId);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    if (isNextRedirectError(error)) {
      throw error;
    }
    console.error("FATAL: Teacher Register Error:", error);
    redirect("/login/teacher/register?error=server-error");
  }
  
  redirect("/teacher/dashboard");
}

export async function registerParentAction(formData: FormData) {
  const name = toDisplayName(String(formData.get("name") || ""));
  const phone = normalizePhone(String(formData.get("phone") || ""));
  const studentName = toDisplayName(String(formData.get("studentName") || ""));
  const classCode = normalizeJoinCode(String(formData.get("classCode") || ""));
  const password = String(formData.get("password") || "");

  if (!name || !phone || !studentName || !classCode || !password) {
    redirect("/login/parent/register?error=missing-fields");
  }

  if (password.length < 6) {
    redirect("/login/parent/register?error=weak-password");
  }

  try {
    const classCodeCandidates = getJoinCodeLookupCandidates(classCode);
    const classroomResult = await db.query<ClassroomLookupRow>(
      `SELECT "id", "code", "schoolId", "teacherId" FROM "Classroom" WHERE "code" = ANY($1::text[])`,
      [classCodeCandidates]
    );

    if (classroomResult.rows.length === 0) {
      redirect("/login/parent/register?error=class-not-found");
    }

    // The candidate list widens one typed code into several prefix and legacy
    // spellings, so more than one classroom can match it. An exact match always
    // wins; without one, an ambiguous match is refused rather than enrolling
    // the student into whichever row the database happened to return first.
    const exactMatch =
      classroomResult.rows.find((row) => row.code === classCode) ?? null;

    if (!exactMatch && classroomResult.rows.length > 1) {
      redirect("/login/parent/register?error=class-not-found");
    }

    const classroom = exactMatch ?? classroomResult.rows[0];

    // Check if user already exists
    const existingResult = await db.query(
      `SELECT u."id", u."passwordHash", u."role", u."isActive", p."id" as "parentId",
              (SELECT COUNT(*) FROM "_ParentStudents" WHERE "A" = p."id") as "studentCount"
       FROM "User" u
       LEFT JOIN "Parent" p ON p."userId" = u."id"
       WHERE u."phone" = $1 OR u."email" = $2
       LIMIT 1`,
      [phone, `parent-${phone}@okul.local`]
    );

    if (existingResult.rows.length > 0) {
      const existing = existingResult.rows[0];

      if (existing.role !== "PARENT" || !existing.parentId) {
        redirect("/login/parent/register?error=phone-exists");
      }

      // Deactivated accounts must not be logged in through registration.
      if (!existing.isActive) {
        redirect("/login/parent/register?error=user-not-found");
      }

      const isExistingParentPasswordValid = await bcrypt.compare(
        password,
        existing.passwordHash
      );

      if (!isExistingParentPasswordValid) {
        redirect("/login/parent/register?error=invalid-password");
      }

      if (parseInt(existing.studentCount) >= 4) {
        redirect("/login/parent/register?error=too-many-students");
      }

      const studentId = crypto.randomUUID();
      const client = await db.pool.connect();
      try {
        await client.query("BEGIN");

        const studentResult = await client.query(
          `INSERT INTO "Student" ("id", "name", "schoolId", "classroomId", "teacherId")
           VALUES ($1, $2, $3, $4, $5)
           RETURNING "id"`,
          [studentId, studentName, classroom.schoolId, classroom.id, classroom.teacherId]
        );

        const createdStudentId = studentResult.rows[0].id;

        await client.query(
          `INSERT INTO "_ParentStudents" ("A", "B") VALUES ($1, $2)`,
          [existing.parentId, createdStudentId]
        );

        if (classroom.teacherId) {
          await client.query(
            `INSERT INTO "_TeacherParents" ("A", "B")
             VALUES ($1, $2)
             ON CONFLICT DO NOTHING`,
            [existing.parentId, classroom.teacherId]
          );
        }

        await client.query("COMMIT");

        await createSession(existing.id);
        redirect("/parent/dashboard");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = crypto.randomUUID();
    const parentId = crypto.randomUUID();
    const studentId = crypto.randomUUID();

    // Transaction: create User + Parent + Student + link them
    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");

      const userResult = await client.query(
        `INSERT INTO "User" ("id", "name", "email", "phone", "passwordHash", "role", "schoolId", "isActive", "createdAt")
         VALUES ($1, $2, $3, $4, $5, 'PARENT', $6, true, NOW())
         RETURNING "id"`,
        [userId, name, `parent-${phone}@okul.local`, phone, passwordHash, classroom.schoolId]
      );

      const createdUserId = userResult.rows[0].id;

      const parentResult = await client.query(
        `INSERT INTO "Parent" ("id", "userId")
         VALUES ($1, $2)
         RETURNING "id"`,
        [parentId, createdUserId]
      );

      const createdParentId = parentResult.rows[0].id;

      const studentResult = await client.query(
        `INSERT INTO "Student" ("id", "name", "schoolId", "classroomId", "teacherId")
         VALUES ($1, $2, $3, $4, $5)
         RETURNING "id"`,
        [studentId, studentName, classroom.schoolId, classroom.id, classroom.teacherId]
      );

      const createdStudentId = studentResult.rows[0].id;

      // Link parent to student (many-to-many)
      await client.query(
        `INSERT INTO "_ParentStudents" ("A", "B") VALUES ($1, $2)`,
        [createdParentId, createdStudentId]
      );

      // Link parent to teacher (many-to-many)
      if (classroom.teacherId) {
        await client.query(
          `INSERT INTO "_TeacherParents" ("A", "B") VALUES ($1, $2)`,
          [createdParentId, classroom.teacherId]
        );
      }

      await client.query("COMMIT");

      await createSession(createdUserId);
      redirect("/parent/dashboard");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    if (isNextRedirectError(error)) {
      throw error;
    }
    console.error("FATAL: Parent Register Error:", error);
    redirect("/login/parent/register?error=server-error");
  }
}
