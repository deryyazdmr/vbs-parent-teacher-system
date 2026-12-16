import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { getTodayDateString } from "@/lib/dateOnly";
import { getClassroomAttendanceData } from "../actions";
import AttendancePageContent from "../AttendancePageContent";

interface PageProps {
  params: Promise<{ classId: string }>;
}

export default async function AttendancePage({ params }: PageProps) {
  const { classId } = await params;

  // Verify auth
  await requireAuth("TEACHER");

  let initialData;
  try {
    // Initial fetch for the current date
    const today = getTodayDateString();
    initialData = await getClassroomAttendanceData(classId, today);
  } catch (error) {
    console.error("Attendance page error:", error);
    // If not found or unauthorized
    return notFound();
  }

  return (
    <AttendancePageContent
      classroomId={classId}
      initialData={initialData}
    />
  );
}
