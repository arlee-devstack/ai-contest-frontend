import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

function getContestId(pathname: string) {
  // .../api/proxy/admin/contests/{id}/participants
  const m = pathname.match(/\/api\/proxy\/admin\/contests\/([^/]+)\/participants\/?$/);
  return m?.[1];
}

export async function GET(req: NextRequest) {
  const id = getContestId(req.nextUrl.pathname);

  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json(
      { detail: `Missing id (pathname=${req.nextUrl.pathname})` },
      { status: 400 }
    );
  }

  const stage = req.nextUrl.searchParams.get("stage") ?? "prelim";
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const page = req.nextUrl.searchParams.get("page") ?? "1";
  const page_size = req.nextUrl.searchParams.get("page_size") ?? "10";

  const result = await apiFetch(
    `/admin/contests/${id}/participants?stage=${stage}&q=${encodeURIComponent(
      q
    )}&page=${page}&page_size=${page_size}`,
    { method: "GET", auth: true }
  );

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}