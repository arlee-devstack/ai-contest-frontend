import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Ctx = {
  params: Promise<{ id: string; quizId: string }>;
};

export async function GET(_: NextRequest, { params }: Ctx) {
  const { id, quizId } = await params;

  const res = await apiFetch(
    `/admin/contests/${id}/prelim-quizzes/${quizId}`,
    { method: "GET" }
  );

  if (!res.ok) {
    return NextResponse.json(res.error, { status: res.status || 500 });
  }

  return NextResponse.json(res.data, { status: 200 });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id, quizId } = await params;
  const body = await req.json();

  const res = await apiFetch(
    `/admin/contests/${id}/prelim-quizzes/${quizId}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    return NextResponse.json(res.error, { status: res.status || 500 });
  }

  return NextResponse.json(res.data, { status: 200 });
}

export async function DELETE(_: NextRequest, { params }: Ctx) {
  const { id, quizId } = await params;

  const res = await apiFetch(
    `/admin/contests/${id}/prelim-quizzes/${quizId}`,
    { method: "DELETE" }
  );

  if (!res.ok) {
    return NextResponse.json(res.error, { status: res.status || 500 });
  }

  return new NextResponse(null, { status: 204 });
}