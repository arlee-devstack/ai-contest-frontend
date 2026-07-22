import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

async function proxy(method: "GET" | "PUT", body?: unknown) {
  const result = await apiFetch("/admin/maintenance", { method, auth: true, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function GET() {
  return proxy("GET");
}

export async function PUT(req: NextRequest) {
  return proxy("PUT", await req.json());
}
