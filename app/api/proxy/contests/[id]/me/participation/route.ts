import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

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
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}