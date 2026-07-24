import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const result = await apiFetch(
    `/admin/blocklist/logs/attempts?${req.nextUrl.searchParams.toString()}`,
    { method: "GET", auth: true }
  );

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}
