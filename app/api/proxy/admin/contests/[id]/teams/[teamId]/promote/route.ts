import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function POST(req: NextRequest) {
  const parts = req.nextUrl.pathname.split("/");

  // .../admin/contests/{id}/teams/{teamId}/promote
  const cIdx = parts.findIndex((p) => p === "contests");
  const tIdx = parts.findIndex((p) => p === "teams");

  const id = cIdx >= 0 ? parts[cIdx + 1] : undefined;
  const teamId = tIdx >= 0 ? parts[tIdx + 1] : undefined;

  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json({ detail: "Missing contest id" }, { status: 400 });
  }
  if (!teamId || teamId === "undefined" || teamId === "null") {
    return NextResponse.json({ detail: "Missing team id" }, { status: 400 });
  }

  const result = await apiFetch(
    `/admin/contests/${id}/teams/${teamId}/promote`,
    { method: "POST", auth: true }
  );

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}