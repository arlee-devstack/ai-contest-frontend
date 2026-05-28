import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

function getIds(pathname: string) {
  const parts = pathname.split("/");
  const cIdx = parts.findIndex((p) => p === "contests");
  const tIdx = parts.findIndex((p) => p === "teams");

  return {
    id: cIdx >= 0 ? parts[cIdx + 1] : undefined,
    teamId: tIdx >= 0 ? parts[tIdx + 1] : undefined,
  };
}

export async function POST(req: NextRequest) {
  const { id, teamId } = getIds(req.nextUrl.pathname);

  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json({ detail: "Missing contest id" }, { status: 400 });
  }
  if (!teamId || teamId === "undefined" || teamId === "null") {
    return NextResponse.json({ detail: "Missing team id" }, { status: 400 });
  }

  const result = await apiFetch(
    `/admin/contests/${id}/teams/${teamId}/demote`,
    { method: "POST", auth: true }
  );

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}
