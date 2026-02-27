import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  // ✅ pathname: /api/proxy/contests/1/team-name
  // pop()은 마지막 세그먼트(team-name)이라 id가 아님
  // => -2 위치가 id
  const parts = req.nextUrl.pathname.split("/").filter(Boolean);
  const id = parts.at(-2); // ✅ contests/{id}/team-name 에서 {id}

  const name = req.nextUrl.searchParams.get("name");

  if (!id) return NextResponse.json({ detail: "Missing id" }, { status: 400 });
  if (!name) return NextResponse.json({ detail: "Missing name" }, { status: 400 });

  const result = await apiFetch(`/contests/${id}/team-name?name=${encodeURIComponent(name)}`, {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}