// app/api/proxy/admin/qna/questions/[questionId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

type Params = {
  params: Promise<{ questionId: string }>;
};

export async function DELETE(_req: NextRequest, ctx: Params) {
  const { questionId } = await ctx.params;

  const result = await apiFetch(`/admin/qna/questions/${questionId}`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return NextResponse.json(
      result.error ?? { message: "질문 삭제에 실패했습니다." },
      { status: result.status || 500 }
    );
  }

  return new NextResponse(null, { status: 204 });
}