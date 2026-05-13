import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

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
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;

  const result = await apiFetch(`/admin/contests/${id}`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }

  return withSetCookies(new NextResponse(null, { status: 204 }), result.setCookies);
}
