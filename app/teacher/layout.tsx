import { requireAuth } from "@/lib/auth";

export default async function TeacherLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuth("TEACHER");

  return children;
}
