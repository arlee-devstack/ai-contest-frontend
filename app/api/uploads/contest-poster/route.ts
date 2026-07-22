import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const result = await apiFetch<{ url: string; key: string; filename: string; content_type: string; size: number }>(
    "/uploads/contest-poster",
    { method: "POST", auth: true, body: formData, headers: {} }
  );
  if (!result.ok) {
    return NextResponse.json(result.error ?? { message: "대회 포스터 업로드에 실패했습니다." }, { status: result.status || 500 });
  }
  return NextResponse.json(result.data, { status: 201 });
}
