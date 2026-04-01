import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const quizType = searchParams.get("quizType");

    if (!quizType) {
      return NextResponse.json(
        { message: "quizType is required" },
        { status: 400 }
      );
    }

    const result = await apiFetch(
      `/prelim-quizzes/contests/${id}/access?quiz_type=${quizType}`,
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
        message: "Prelim quiz access proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}