import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const contestId = searchParams.get("contest_id");

  if (!contestId) {
    return NextResponse.json({ detail: "contest_id is required" }, { status: 400 });
  }

  const qs = new URLSearchParams();
  qs.set("contest_id", contestId);

  const path = `/qna?${qs.toString()}`;
  const result = await apiFetch(path, {
    method: "GET",
    auth: false,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status });
  }

  const res = NextResponse.json(result.data);
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";
  const body = contentType.includes("multipart/form-data")
    ? await req.formData()
    : await req.json();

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
