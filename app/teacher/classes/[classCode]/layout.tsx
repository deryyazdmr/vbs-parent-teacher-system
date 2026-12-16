import { ReactNode } from "react";
import ClassBottomNav from "@/components/teacher/ClassBottomNav";

type ClassLayoutProps = {
  children: ReactNode;
  params: Promise<{
    classCode: string;
  }>;
};

export default async function ClassLayout({
  children,
  params,
}: ClassLayoutProps) {
  const { classCode } = await params;

  return (
    <>
      {children}
      <ClassBottomNav classCode={classCode} />
    </>
  );
}
