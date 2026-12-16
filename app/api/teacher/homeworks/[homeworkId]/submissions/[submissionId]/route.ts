import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { updateSubmissionSchema } from "@/lib/validation/homework";
import { updateSubmissionEvaluation } from "@/lib/services/homeworks/service";

type HomeworkStatus = "PENDING" | "COMPLETED" | "NOT_COMPLETED";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ homeworkId: string; submissionId: string }> }
) {
  const user = await requireAuth("TEACHER");
  const { submissionId } = await params;

  const json = await request.json().catch(() => null);
  const parsed = updateSubmissionSchema.safeParse(json ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await updateSubmissionEvaluation({
    teacherUserId: user.id,
    submissionId,
    status: parsed.data.status as HomeworkStatus | undefined,
    grade: typeof parsed.data.grade === "undefined" ? undefined : parsed.data.grade,
    feedback: typeof parsed.data.feedback === "undefined" ? undefined : parsed.data.feedback,
  });

  return NextResponse.json({ submission: updated });
}

