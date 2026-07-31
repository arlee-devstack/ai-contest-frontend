import { NextRequest, NextResponse } from "next/server";
const RAW_BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const BASE_URL = RAW_BASE_URL?.replace(/\/+$/, "");
const API_PREFIX = "/api/v1";

function getIds(pathname: string) {
  const parts = pathname.split("/");
  const cIdx = parts.findIndex((p) => p === "contests");
  const tIdx = parts.findIndex((p) => p === "teams");

  return {
    id: cIdx >= 0 ? parts[cIdx + 1] : undefined,
    teamId: tIdx >= 0 ? parts[tIdx + 1] : undefined,
  };
}

export async function GET(req: NextRequest) {
  const { id, teamId } = getIds(req.nextUrl.pathname);

  if (!id || id === "undefined" || id === "null") {
    return NextResponse.json({ detail: "Missing contest id" }, { status: 400 });
  }
  if (!teamId || teamId === "undefined" || teamId === "null") {
    return NextResponse.json({ detail: "Missing team id" }, { status: 400 });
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
  const incomingCookie = req.headers.get("cookie");
  if (incomingCookie) headers.set("cookie", incomingCookie);
  const authorization = req.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);

  let res: Response;
  try {
    const requestInit: RequestInit = {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
    };
    res = await fetch(
      `${BASE_URL}${API_PREFIX}/admin/contests/${id}/teams/${teamId}/certificates.zip`,
      requestInit
    );

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        return NextResponse.json(
          { detail: "Certificate download redirect has no location" },
          { status: 502 }
        );
      }
      res = await fetch(new URL(location, BASE_URL), requestInit);
    }
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof Error ? error.message : "Network error" },
      { status: 502 }
    );
  }

  if (!res.ok) {
    const contentType = res.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : { detail: await res.text().catch(() => res.statusText) };

    return NextResponse.json(payload ?? { detail: res.statusText }, { status: res.status });
  }

  const body = await res.arrayBuffer();
  if (body.byteLength === 0) {
    return NextResponse.json(
      { detail: "다운로드할 증명서가 없습니다." },
      { status: 404 }
    );
  }
  const contentType = res.headers.get("content-type") || "application/zip";
  const contentDisposition =
    res.headers.get("content-disposition") ??
    `attachment; filename="team-${teamId}-certificates.zip"`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": contentDisposition,
      "Cache-Control": "no-store, private",
    },
  });
}
