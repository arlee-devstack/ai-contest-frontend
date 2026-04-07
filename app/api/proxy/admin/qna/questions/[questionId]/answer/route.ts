import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Params = {
  params: Promise<{ questionId: string }>;
};

function safeStatus(status?: number) {
  if (typeof status !== "number") return 500;
  if (status < 200 || status > 599) return 500;
  return status;
}

export async function POST(req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;
  const body = await req.json();

  const result = await apiFetch(`/admin/qna/questions/${questionId}/answer`, {
    method: "POST",
    auth: true,
    body,
  });

  if (!result.ok) {
    return NextResponse.json(result.error ?? { detail: "답변 등록에 실패했습니다." }, {
      status: safeStatus(result.status),
    });
  }

  const res = NextResponse.json(result.data, { status: 201 });
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}

export async function PATCH(req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;
  const body = await req.json();

  const result = await apiFetch(`/admin/qna/questions/${questionId}/answer`, {
    method: "PATCH",
    auth: true,
    body,
  });

  if (!result.ok) {
    return NextResponse.json(result.error ?? { detail: "답변 수정에 실패했습니다." }, {
      status: safeStatus(result.status),
    });
  }

  const res = NextResponse.json(result.data);
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}

export async function DELETE(_req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;

  const result = await apiFetch(`/admin/qna/questions/${questionId}/answer`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(result.error ?? { detail: "답변 삭제에 실패했습니다." }, {
      status: safeStatus(result.status),
    });
  }

  const res = new NextResponse(null, { status: 204 });
  result.setCookies.forEach((cookie) => res.headers.append("set-cookie", cookie));
  return res;
}