import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Ctx = {
  params: Promise<{ id: string; quizId: string }>;
};

export async function GET(_: NextRequest, { params }: Ctx) {
  const { id, quizId } = await params;

  const res = await apiFetch(
    `/admin/contests/${id}/prelim-quizzes/${quizId}/analytics`,
    { method: "GET", auth: true }
  );

  if (!res.ok) {
    return NextResponse.json(res.error, { status: res.status || 500 });
  }

  return NextResponse.json(res.data, { status: 200 });
}
