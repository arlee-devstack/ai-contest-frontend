import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

const SERVER_ERROR_MESSAGE = "서버 오류가 발생했습니다. 관리자에게 문의하세요.";

function publicErrorPayload(status: number, fallbackMessage: string, error?: unknown) {
  if (status >= 500 || status === 0) {
    return { message: SERVER_ERROR_MESSAGE };
  }

  return error ?? { message: fallbackMessage };
}

function summarizeFormData(formData: FormData) {
  const files = formData.getAll("files").map((value) => {
    if (value instanceof File) {
      return {
        name: value.name,
        type: value.type,
        size: value.size,
      };
    }
    return { value: String(value) };
  });

  return {
    contest_id: formData.get("contest_id"),
    title: formData.get("title"),
    content_html_length: String(formData.get("content_html") ?? "").length,
    is_published: formData.get("is_published"),
    files,
  };
}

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
  try {
    const contentType = req.headers.get("content-type") ?? "";
    const isMultipart = contentType.includes("multipart/form-data");
    const body = isMultipart ? await req.formData() : await req.json();
    const requestSummary = isMultipart
      ? summarizeFormData(body as FormData)
      : {
          contest_id: body?.contest_id,
          title: body?.title,
          content_html_length: String(body?.content_html ?? "").length,
          is_published: body?.is_published,
          files: [],
        };

    const result = await apiFetch(`/notices/${noticeId}`, {
      method: "PATCH",
      auth: true,
      body,
    });

    if (!result.ok) {
      console.error("[notice-proxy] update failed", {
        noticeId,
        status: result.status,
        error: result.error,
        request: requestSummary,
      });

      return withSetCookies(
        NextResponse.json(
          publicErrorPayload(
            result.status,
            "공지사항 수정에 실패했습니다.",
            result.error
          ),
          { status: result.status || 500 }
        ),
        result.setCookies
      );
    }

    return withSetCookies(NextResponse.json(result.data), result.setCookies);
  } catch (error) {
    console.error("[notice-proxy] update exception", { noticeId, error });
    return withSetCookies(
      NextResponse.json(
        { message: SERVER_ERROR_MESSAGE },
        { status: 500 }
      ),
      []
    );
  }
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
