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

function validateIds(id?: string, teamId?: string) {
  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json({ detail: "Missing contest id" }, { status: 400 });
  }
  if (!teamId || teamId === "undefined" || teamId === "null") {
    return NextResponse.json({ detail: "Missing team id" }, { status: 400 });
  }
  return null;
}

export async function GET(req: NextRequest) {
  const { id, teamId } = getIds(req.nextUrl.pathname);
  const invalid = validateIds(id, teamId);
  if (invalid) return invalid;

  const result = await apiFetch(`/admin/contests/${id}/teams/${teamId}`, {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}

export async function DELETE(req: NextRequest) {
  const { id, teamId } = getIds(req.nextUrl.pathname);
  const invalid = validateIds(id, teamId);
  if (invalid) return invalid;

  const result = await apiFetch(`/admin/contests/${id}/teams/${teamId}`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data ?? { ok: true });
}
