import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateStringToPrismaDate, getTodayDateString } from "@/lib/dateOnly";
import AttendanceForm from "./AttendanceForm";
import { notFound } from "next/navigation";

type TeacherAttendancePageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

type StudentRow = {
  id: string;
  name: string;
};

type AttendanceRow = {
  studentId: string;
  status: "PRESENT" | "ABSENT" | "LATE";
};

export default async function TeacherAttendancePage({
  params,
}: TeacherAttendancePageProps) {
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);
  const user = await requireAuth("TEACHER");
  const today = getTodayDateString();
  const todayDate = dateStringToPrismaDate(today);

  const classroomResult = await db.query<ClassroomRow>(
    `SELECT c."id", c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    notFound();
  }

  const [studentsResult, attendanceResult] = await Promise.all([
    db.query<StudentRow>(
      `SELECT "id", "name"
       FROM "Student"
       WHERE "classroomId" = $1
       ORDER BY "name" ASC`,
      [classroom.id]
    ),
    db.query<AttendanceRow>(
      `SELECT "studentId", "status"
       FROM "Attendance"
       WHERE "classroomId" = $1 AND "date" = $2`,
      [classroom.id, todayDate]
    ),
  ]);

  // Map initial attendance for today if exists
  const initialAttendance: Record<string, "PRESENT" | "ABSENT" | "LATE"> = {};
  attendanceResult.rows.forEach((record) => {
    initialAttendance[record.studentId] = record.status;
  });

  // Default to PRESENT for all students if not recorded
  studentsResult.rows.forEach((student) => {
    if (!initialAttendance[student.id]) {
      initialAttendance[student.id] = "PRESENT";
    }
  });

  const students = studentsResult.rows.map((s) => ({
    id: s.id,
    name: s.name,
  }));

  return (
    <AttendanceForm
      classCode={decodedClassCode}
      className={classroom.name}
      students={students}
      initialAttendance={initialAttendance}
    />
  );
}
