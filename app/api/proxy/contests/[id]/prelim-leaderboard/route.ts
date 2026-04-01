import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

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
  } catch (error: any) {
    return NextResponse.json(
      {
        message:
          error?.message ?? "예선 리더보드를 불러오는 중 오류가 발생했습니다.",
      },
      {
        status: error?.status ?? 500,
      }
    );
  }
}