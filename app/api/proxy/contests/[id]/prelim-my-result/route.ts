import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const result = await apiFetch(
      `/prelim-scores/contests/${id}/my-result`,
      {
        method: "GET",
        auth: true,
      }
    );

    if (!result.ok) {
      return NextResponse.json(result.error, { status: result.status || 500 });
    }

    return NextResponse.json(result.data, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      {
        message:
          error?.message ?? "내 예선 제출 결과를 불러오는 중 오류가 발생했습니다.",
      },
      {
        status: error?.status ?? 500,
      }
    );
  }
}
