import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

export default async function OldHomePage({ params }: PageProps) {
  const { classCode } = await params;

  redirect(`/teacher/classes/${classCode}`);
}
