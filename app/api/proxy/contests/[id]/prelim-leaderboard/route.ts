import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

function getErrorResponse(error: unknown, fallbackMessage: string) {
  if (error instanceof Error) {
    return { message: error.message, status: 500 };
  }

  if (typeof error === "object" && error !== null) {
    const payload = error as { message?: unknown; status?: unknown };
    return {
      message:
        typeof payload.message === "string" ? payload.message : fallbackMessage,
      status: typeof payload.status === "number" ? payload.status : 500,
    };
  }

  return { message: fallbackMessage, status: 500 };
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const result = await apiFetch(
      `/prelim-scores/contests/${id}/leaderboard`,
      {
        method: "GET",
      }
    );

    return NextResponse.json(result);
  } catch (error: unknown) {
    const errorResponse = getErrorResponse(
      error,
      "예선 리더보드를 불러오는 중 오류가 발생했습니다."
    );

    return NextResponse.json(
      {
        message: errorResponse.message,
      },
      {
        status: errorResponse.status,
      }
    );
  }
}