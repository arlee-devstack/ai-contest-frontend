import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const { submissionId } = await params;

    const result = await apiFetch(
      `/prelim-quizzes/submissions/${submissionId}`,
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

    const res = NextResponse.json(result.data, { status: 200 });

    for (const cookie of result.setCookies) {
      res.headers.append("set-cookie", cookie);
    }

    return res;
  } catch (error) {
    return NextResponse.json(
      {
        message: "Prelim submission proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}