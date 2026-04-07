import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const contestId = searchParams.get("contest_id");

  const qs = new URLSearchParams();
  if (contestId) qs.set("contest_id", contestId);

  const path = qs.toString() ? `/qna?${qs.toString()}` : "/qna";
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

export async function POST(req: NextRequest) {
  const body = await req.json();

  const result = await apiFetch("/qna", {
    method: "POST",
    auth: true,
    body,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status });
  }

  const res = NextResponse.json(result.data, { status: 201 });
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}