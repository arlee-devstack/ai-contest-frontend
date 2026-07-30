import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(
  _req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ submissionId: string; questionIndex: string }>;
  }
) {
  try {
    const { submissionId, questionIndex } = await params;
    const result = await apiFetch(
      `/prelim-quizzes/submissions/${submissionId}/questions/${questionIndex}`,
      {
        method: "GET",
        auth: true,
      }
    );

    if (!result.ok) {
      return NextResponse.json(result.error, {
        status: result.status || 500,
      });
    }

    const response = NextResponse.json(result.data, { status: 200 });
    for (const cookie of result.setCookies) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        message: "Prelim question navigation proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
