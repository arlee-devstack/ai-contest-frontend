import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  try {
    const { submissionId } = await params;
    const { searchParams } = new URL(req.url);
    const autoSubmit =
      searchParams.get("auto_submit") === "true" ||
      searchParams.get("autoSubmit") === "true";

    const result = await apiFetch(
      `/prelim-quizzes/submissions/${submissionId}/submit${
        autoSubmit ? "?auto_submit=true" : ""
      }`,
      {
        method: "POST",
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
        message: "Prelim submit proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}