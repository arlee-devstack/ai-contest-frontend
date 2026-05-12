import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Ctx = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();

  const result = await apiFetch(`/admin/contests/${id}`, {
    method: "PATCH",
    auth: true,
    body,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;

  const result = await apiFetch(`/admin/contests/${id}`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return new NextResponse(null, { status: 204 });
}
