import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET() {
  const r = await apiFetch("/auth/me", { method: "GET", auth: true });
  if (!r.ok) return NextResponse.json(r.error, { status: r.status });
  return NextResponse.json(r.data);
}