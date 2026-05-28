import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Ctx = {
  params: Promise<{ id: string }>;
};

export async function GET(_: NextRequest, { params }: Ctx) {
  const { id } = await params;

  const res = await apiFetch(`/admin/contests/${id}/final-submissions/teams`, {
    method: "GET",
    auth: true,
  });

  if (!res.ok) {
    return NextResponse.json(res.error, { status: res.status || 500 });
  }

  return NextResponse.json(res.data, { status: 200 });
}
