import { NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export async function GET() {
  const result = await apiFetch("/me/contests", {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}
