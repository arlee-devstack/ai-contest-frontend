import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type");
  const contentLength = req.headers.get("content-length");

  if (
    !contentType ||
    !contentType.toLowerCase().startsWith("multipart/form-data;") ||
    !contentType.toLowerCase().includes("boundary=")
  ) {
    return NextResponse.json(
      {
        message:
          "올바른 multipart/form-data 요청이 아닙니다.",
      },
      { status: 400 }
    );
  }

  if (!req.body) {
    return NextResponse.json(
      { message: "업로드할 파일이 없습니다." },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    // 브라우저가 만든 boundary를 그대로 보존
    "content-type": contentType,
  };

  if (contentLength) {
    // raw body를 그대로 전달하므로 원래 길이도 그대로 사용 가능
    headers["content-length"] = contentLength;
  }

  const result = await apiFetch<{
    url: string;
    key: string;
    filename: string;
    content_type: string;
    size: number;
  }>("/uploads/editor-image", {
    method: "POST",
    auth: true,
    headers,

    // req.formData() 호출하지 않음
    // multipart raw stream 그대로 전달
    body: req.body,
    redirect: "manual",
  });

  if (!result.ok) {
    console.error("[editor-image upload failed]", {
      status: result.status,
      error: result.error,
    });

    return NextResponse.json(
      result.error ?? {
        message: "이미지 업로드에 실패했습니다.",
      },
      { status: result.status || 500 }
    );
  }

  return NextResponse.json(result.data, {
    status: 201,
  });
}