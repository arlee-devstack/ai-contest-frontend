import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ noticeId: string }> }
) {
  const { noticeId } = await params;

  const result = await apiFetch(`/notices/${noticeId}`, {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(
        result.error ?? { message: "공지사항 상세 조회에 실패했습니다." },
        { status: result.status || 500 }
      ),
      result.setCookies
    );
  }

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ noticeId: string }> }
) {
  const { noticeId } = await params;
  const body = await req.json();

  const result = await apiFetch(`/notices/${noticeId}`, {
    method: "PATCH",
    auth: true,
    body,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(
        result.error ?? { message: "공지사항 수정에 실패했습니다." },
        { status: result.status || 500 }
      ),
      result.setCookies
    );
  }

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ noticeId: string }> }
) {
  const { noticeId } = await params;

  const result = await apiFetch(`/notices/${noticeId}`, {
    method: "DELETE",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(
        result.error ?? { message: "공지사항 삭제에 실패했습니다." },
        { status: result.status || 500 }
      ),
      result.setCookies
    );
  }

  return withSetCookies(new NextResponse(null, { status: 204 }), result.setCookies);
}
