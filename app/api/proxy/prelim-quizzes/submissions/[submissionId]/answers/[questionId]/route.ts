import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function PUT(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ submissionId: string; questionId: string }>;
  }
) {
  try {
    const { submissionId, questionId } = await params;
    const body = await req.json();

    const result = await apiFetch(
      `/prelim-quizzes/submissions/${submissionId}/answers/${questionId}`,
      {
        method: "PUT",
        auth: true,
        body,
      }
    );

    if (!result.ok) {
      return NextResponse.json(result.error, {
        status: result.status || 500,
      });
    }

    const res = NextResponse.json(result.data, { status: 200 });

    for (const cookie of result.setCookies) {
      res.headers.append("set-cookie", cookie);
    }

    return res;
  } catch (error) {
    return NextResponse.json(
      {
        message: "Prelim answer save proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}