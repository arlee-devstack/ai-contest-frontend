import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const result = await apiFetch(`/auth/me`, {
    method: "GET",
    headers: { cookie: req.headers.get("cookie") ?? "" },
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const result = await apiFetch(`/auth/me`, {
    method: "PATCH",
    body,
    headers: { cookie: req.headers.get("cookie") ?? "" },
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}
