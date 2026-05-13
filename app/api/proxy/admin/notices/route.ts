import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export async function GET() {
  const result = await apiFetch("/notices/admin/all", {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(
        result.error ?? { message: "공지사항 목록 조회에 실패했습니다." },
        { status: result.status || 500 }
      ),
      result.setCookies
    );
  }

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const result = await apiFetch("/notices", {
    method: "POST",
    auth: true,
    body,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(
        result.error ?? { message: "공지사항 생성에 실패했습니다." },
        { status: result.status || 500 }
      ),
      result.setCookies
    );
  }

  return withSetCookies(
    NextResponse.json(result.data, { status: 201 }),
    result.setCookies
  );
}
