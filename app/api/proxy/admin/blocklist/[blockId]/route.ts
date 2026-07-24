import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type Context = { params: Promise<{ blockId: string }> };

export async function PATCH(req: NextRequest, { params }: Context) {
  const { blockId } = await params;
  const result = await apiFetch(`/admin/blocklist/${encodeURIComponent(blockId)}`, {
    method: "PATCH",
    auth: true,
    body: await req.json(),
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const { blockId } = await params;
  const result = await apiFetch(`/admin/blocklist/${encodeURIComponent(blockId)}`, {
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
