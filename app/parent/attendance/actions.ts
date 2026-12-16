"use server";

import { requireAuth } from "@/lib/auth";
import { formatClassroomName } from "@/lib/classroom-format";
import { db } from "@/lib/db";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

type StudentRow = {
  id: string;
  name: string;
  classroomName: string | null;
};


type AttendanceRow = {
  id: string;
  date: string;
  status: AttendanceStatus;
};

/**
 * Robustly fetches attendance data for the students linked to the authenticated parent.
 */
export async function getParentAttendanceData(studentId?: string) {
  const user = await requireAuth("PARENT");

  try {
    const studentsResult = await db.query<StudentRow>(
      `SELECT s."id", s."name", c."name" as "classroomName"
       FROM "Parent" p
       JOIN "_ParentStudents" ps ON ps."A" = p."id"
       JOIN "Student" s ON s."id" = ps."B"
       LEFT JOIN "Classroom" c ON c."id" = s."classroomId"
       WHERE p."userId" = $1
       ORDER BY s."name" ASC`,
      [user.id]
    );

    if (studentsResult.rows.length === 0) {
      return { students: [], activeStudent: null };
    }

    // If studentId is provided, look for it. Otherwise, default to the first student.
    const activeStudent = studentId 
      ? studentsResult.rows.find((s) => s.id === studentId) || studentsResult.rows[0]
      : studentsResult.rows[0];

    const attendanceResult = await db.query<AttendanceRow>(
      `SELECT "id", "date"::date::text AS "date", "status"
       FROM "Attendance"
       WHERE "studentId" = $1
       ORDER BY "date" DESC`,
      [activeStudent.id]
    );

    const totalAbsences = attendanceResult.rows.filter((a) => a.status === "ABSENT").length;
    const totalPresent = attendanceResult.rows.filter((a) => a.status === "PRESENT").length;

    return {
      students: studentsResult.rows.map((s) => ({
        id: s.id,
        name: s.name,
        classroomName: s.classroomName || "Sınıf Bilgisi Yok",
      })),
      activeStudent: {
        id: activeStudent.id,
        name: activeStudent.name,
        classroomName: activeStudent.classroomName || "Sınıf Bilgisi Yok",
        stats: {
          totalAbsences,
          totalPresent,
          totalRecords: attendanceResult.rows.length,
        },
        history: attendanceResult.rows.map((a) => {
          console.log("[PARENT ATTENDANCE DATE DEBUG]", {
            attendanceId: a.id,
            rawDbValue: a.date,
            uiFormattedValue: a.date,
          });
          
          return {
            id: a.id,
            date: a.date,
            status: a.status,
          };
        })
      }
    };
  } catch (error) {
    console.error("--- PARENT ATTENDANCE DATA FETCH ERROR ---");
    console.error(error);
    throw error;
  }
}
