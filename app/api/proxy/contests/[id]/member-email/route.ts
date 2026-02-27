import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  // pathname: /api/proxy/contests/1/member-email
  const parts = req.nextUrl.pathname.split("/").filter(Boolean);
  const id = parts.at(-2); // ✅ {id}
  const email = req.nextUrl.searchParams.get("email"); // ✅ email

  if (!id) return NextResponse.json({ detail: "Missing id" }, { status: 400 });
  if (!email) return NextResponse.json({ detail: "Missing email" }, { status: 400 });

  const result = await apiFetch(
    `/contests/${id}/member-email?email=${encodeURIComponent(email)}`,
    { method: "GET", auth: true }
  );

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}