import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { publishHomework } from "@/lib/services/homeworks/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ homeworkId: string }> }
) {
  const user = await requireAuth("TEACHER");
  const { homeworkId } = await params;
  await publishHomework({ teacherUserId: user.id, homeworkId });
  return NextResponse.json({ ok: true });
}

