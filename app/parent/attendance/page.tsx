import { requireAuth } from "@/lib/auth";
import { getParentAttendanceData } from "./actions";
import AttendanceHistoryClient from "./AttendanceHistoryClient";

type ParentAttendancePageProps = {
  searchParams?: Promise<{
    studentId?: string;
  }>;
};

export default async function ParentAttendancePage({
  searchParams,
}: ParentAttendancePageProps) {
  await requireAuth("PARENT");
  const params = searchParams ? await searchParams : {};

  const initialData = await getParentAttendanceData(params.studentId);

  return (
    <AttendanceHistoryClient initialData={initialData} />
  );
}
