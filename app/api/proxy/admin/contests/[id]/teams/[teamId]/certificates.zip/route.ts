import { NextRequest, NextResponse } from "next/server";
import { headers as nextHeaders } from "next/headers";

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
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

  const headers = new Headers({
    Accept: "application/zip, application/octet-stream, */*",
  });
  const incomingCookie = (await nextHeaders()).get("cookie");
  if (incomingCookie) headers.set("cookie", incomingCookie);

  let res: Response;
  try {
    res = await fetch(
      `${BASE_URL}${API_PREFIX}/admin/contests/${id}/teams/${teamId}/certificates.zip`,
      {
        method: "GET",
        headers,
        cache: "no-store",
        credentials: "include",
      }
    );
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
  const contentType = res.headers.get("content-type") || "application/zip";

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="team-${teamId}-certificates.zip"`,
    },
  });
}
