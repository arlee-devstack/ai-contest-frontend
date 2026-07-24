import { NextRequest, NextResponse } from "next/server";
import {
  apiFetch,
  withSetCookies,
} from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

type UploadResponse = {
  url: string;
  key: string;
  filename: string;
  content_type: string;
  size: number;
};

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
      {
        message: "업로드할 파일이 없습니다.",
      },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    // 브라우저가 만든 multipart boundary를 그대로 전달한다.
    "content-type": contentType,
  };

  if (contentLength) {
    // body를 수정하지 않고 그대로 전달하므로 원본 길이를 유지한다.
    headers["content-length"] = contentLength;
  }

  const result = await apiFetch<UploadResponse>(
    "/uploads/prelim-question-image",
    {
      method: "POST",
      auth: true,
      headers,
      body: req.body,
      redirect: "manual",
    }
  );

  if (!result.ok) {
    console.error("[prelim-question-image upload failed]", {
      status: result.status,
      error: result.error,
      incomingContentType: contentType,
      incomingContentLength: contentLength,
    });

    return withSetCookies(
      NextResponse.json(
        result.error ?? {
          message:
            "예선 문제 이미지 업로드에 실패했습니다.",
        },
        {
          status: result.status || 500,
        }
      ),
      result.setCookies
    );
  }

  return withSetCookies(
    NextResponse.json(result.data, {
      status: 201,
    }),
    result.setCookies
  );
}