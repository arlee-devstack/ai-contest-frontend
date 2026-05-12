import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function POST(req: NextRequest) {
  const body = await req.json();

  const result = await apiFetch("/admin/contests", {
    method: "POST",
    auth: true,
    body,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data, { status: 201 });
}
