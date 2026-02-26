import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET() {
  const result = await apiFetch(`/contests`, { method: "GET" });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }
  return NextResponse.json(result.data);
}