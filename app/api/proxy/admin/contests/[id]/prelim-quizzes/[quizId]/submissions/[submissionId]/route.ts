import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type Context = {
  params: Promise<{
    id: string;
    quizId: string;
    submissionId: string;
  }>;
};

export async function DELETE(_req: NextRequest, { params }: Context) {
  const { id, quizId, submissionId } = await params;
  const result = await apiFetch(
    `/admin/contests/${encodeURIComponent(id)}/prelim-quizzes/${encodeURIComponent(quizId)}/submissions/${encodeURIComponent(submissionId)}`,
    {
      method: "DELETE",
      auth: true,
    }
  );

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }

  return withSetCookies(
    new NextResponse(null, { status: 204 }),
    result.setCookies
  );
}
