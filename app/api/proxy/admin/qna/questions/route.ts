import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const qs = new URLSearchParams();
  const contestId = searchParams.get("contest_id");
  if (contestId) qs.set("contest_id", contestId);

  const path = qs.toString()
    ? `/admin/qna/questions?${qs.toString()}`
    : "/admin/qna/questions";

  const result = await apiFetch(path, {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status });
  }

  const res = NextResponse.json(result.data);
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}
