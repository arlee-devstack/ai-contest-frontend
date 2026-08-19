import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type Ctx = { params: Promise<{ id: string; compensationId: string }> };

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id, compensationId } = await params;

  const result = await apiFetch(
    `/admin/contests/${id}/submission-compensations/${encodeURIComponent(compensationId)}`,
    { method: "DELETE", auth: true }
  );

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(new NextResponse(null, { status: 204 }), result.setCookies);
}
