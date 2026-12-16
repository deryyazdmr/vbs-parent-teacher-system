import { NextResponse } from "next/server";
import { createHomeworkDraftSchema } from "@/lib/validation/homework";
import { createHomeworkDraft } from "@/lib/services/homeworks/service";
import { requireAuth } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ classCode: string }> }
) {
  const { classCode } = await params;

  const json = await request.json().catch(() => null);
  const parsed = createHomeworkDraftSchema.safeParse({
    ...(json ?? {}),
    classCode,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const user = await requireAuth("TEACHER");

  const homeworkId = await createHomeworkDraft({
    teacherUserId: user.id,
    classCode,
    subjectId: parsed.data.subjectId,
    subjectName: parsed.data.subjectName,
    title: parsed.data.title,
    description: parsed.data.description,
    dueDate: new Date(parsed.data.dueDate),
  });

  return NextResponse.json({ homeworkId }, { status: 201 });
}

