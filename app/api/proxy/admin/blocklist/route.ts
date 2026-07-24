import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const result = await apiFetch(`/admin/blocklist?${req.nextUrl.searchParams.toString()}`, {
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

export async function POST(req: NextRequest) {
  let body: Awaited<ReturnType<NextRequest["json"]>>;

  try {
    body = await req.json();
  } catch (error) {
    console.error("[admin blocklist proxy] invalid POST body", error);
    return NextResponse.json({ detail: "Invalid request body" }, { status: 400 });
  }

  console.info("[admin blocklist proxy] POST /admin/blocklist", body);

  const result = await apiFetch("/admin/blocklist", {
    method: "POST",
    auth: true,
    body,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(
    NextResponse.json(result.data, { status: 201 }),
    result.setCookies
  );
}
