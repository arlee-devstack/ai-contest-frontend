import { NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await context.params; // ✅ 핵심: await
  const id = Number.parseInt(idStr, 10);

  if (!Number.isFinite(id)) {
    return NextResponse.json({ detail: "Invalid contest id" }, { status: 400 });
  }

  const result = await apiFetch(`/contests/${id}/me/participation`, {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}
