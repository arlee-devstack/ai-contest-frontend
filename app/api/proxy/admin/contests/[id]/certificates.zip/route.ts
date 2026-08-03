import { NextRequest, NextResponse } from "next/server";

const RAW_BASE_URL =
  process.env.BACKEND_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const BASE_URL = RAW_BASE_URL?.replace(/\/+$/, "");
const API_PREFIX = "/api/v1";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json({ detail: "Missing contest id" }, { status: 400 });
  }
  if (!BASE_URL) {
    return NextResponse.json(
      { detail: "Backend base URL is not configured" },
      { status: 500 }
    );
  }

  const headers = new Headers({
    Accept: "application/zip, application/octet-stream, */*",
  });
  const cookie = req.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const authorization = req.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);

  let response: Response;
  try {
    const requestInit: RequestInit = {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
    };
    response = await fetch(
      `${BASE_URL}${API_PREFIX}/admin/contests/${id}/certificates.zip`,
      requestInit
    );

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        return NextResponse.json(
          { detail: "Certificate download redirect has no location" },
          { status: 502 }
        );
      }
      response = await fetch(new URL(location, BASE_URL), requestInit);
    }
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof Error ? error.message : "Network error" },
      { status: 502 }
    );
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : { detail: await response.text().catch(() => response.statusText) };
    return NextResponse.json(
      payload ?? { detail: response.statusText },
      { status: response.status }
    );
  }

  const body = await response.arrayBuffer();
  if (body.byteLength === 0) {
    return NextResponse.json(
      { detail: "다운로드할 증명서가 없습니다." },
      { status: 404 }
    );
  }

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": response.headers.get("content-type") || "application/zip",
      "Content-Disposition":
        response.headers.get("content-disposition") ??
        `attachment; filename="contest-${id}-certificates.zip"`,
      "Cache-Control": "no-store, private",
    },
  });
}
