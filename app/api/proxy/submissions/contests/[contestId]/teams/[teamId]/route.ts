// app/api/proxy/submissions/contests/[contestId]/teams/[teamId]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getSetCookies, withSetCookies } from "@/lib/api/apiFetch.server";

type Params = Promise<{
  contestId: string;
  teamId: string;
}>;

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;

const API_PREFIX = "/api/v1";

export async function GET(
  req: NextRequest,
  { params }: { params: Params }
) {
  const { contestId, teamId } = await params;

  const targetUrl = `${BASE_URL}${API_PREFIX}/submissions/contests/${contestId}/teams/${teamId}`;

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      headers: {
        cookie: req.headers.get("cookie") ?? "",
      },
      cache: "no-store",
      credentials: "include",
    });

    const contentType = res.headers.get("content-type") || "";
    const data: unknown = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    const setCookies = getSetCookies(res.headers);

    return withSetCookies(NextResponse.json(data, { status: res.status }), setCookies);
  } catch (error: unknown) {
    return NextResponse.json(
      {
        message: "Submission history proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  const { contestId, teamId } = await params;

  const targetUrl = `${BASE_URL}${API_PREFIX}/submissions/contests/${contestId}/teams/${teamId}`;

  try {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: {
        cookie: req.headers.get("cookie") ?? "",
      },
      cache: "no-store",
      credentials: "include",
    });

    const contentType = res.headers.get("content-type") || "";
    const data: unknown = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    const setCookies = getSetCookies(res.headers);

    return withSetCookies(NextResponse.json(data, { status: res.status }), setCookies);
  } catch (error: unknown) {
    return NextResponse.json(
      {
        message: "Submission proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
