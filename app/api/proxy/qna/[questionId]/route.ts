import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Params = {
  params: Promise<{ questionId: string }>;
};

export async function GET(_req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;

  const result = await apiFetch(`/qna/${questionId}`, {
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

export async function PATCH(req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;
  const contentType = req.headers.get("content-type") ?? "";
  const body = contentType.includes("multipart/form-data")
    ? await req.formData()
    : await req.json();

  const result = await apiFetch(`/qna/${questionId}`, {
    method: "PATCH",
    auth: true,
    body,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status });
  }

  const res = NextResponse.json(result.data);
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}

export async function DELETE(_req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;

  const result = await apiFetch(`/qna/${questionId}`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error, { status: result.status });
  }

  const res = new NextResponse(null, { status: 204 });
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}
