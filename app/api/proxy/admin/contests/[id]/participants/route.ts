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
  const sort_by = req.nextUrl.searchParams.get("sort_by");
  const sort_order = req.nextUrl.searchParams.get("sort_order");
  const query = new URLSearchParams({
    stage,
    q,
    search: q,
    page,
    page_size,
  });
  if (sort_by === "prelim_score" || sort_by === "final_score") {
    query.set("sort_by", sort_by);
    query.set("sort_order", sort_order === "asc" ? "asc" : "desc");
  }

  const result = await apiFetch(
    `/admin/contests/${id}/participants?${query.toString()}`,
    { method: "GET", auth: true }
  );

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status || 500 });
  }

  return NextResponse.json(result.data);
}
