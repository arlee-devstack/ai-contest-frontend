import { NextRequest, NextResponse } from "next/server";
import { headers as nextHeaders } from "next/headers";
import { getSetCookies, withSetCookies } from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const API_PREFIX = "/api/v1";

function normalizeNext(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next");
  if (!next) return new URL("/", req.url).toString();

  try {
    return new URL(next).toString();
  } catch {
    return new URL(next.startsWith("/") ? next : "/", req.url).toString();
  }
}

export async function GET(req: NextRequest) {
  const next = normalizeNext(req);

  const incomingCookie = (await nextHeaders()).get("cookie") ?? "";

  const backendLogoutUrl = `${BASE_URL}${API_PREFIX}/auth/logout?next=${encodeURIComponent(next)}`;

  const backendRes = await fetch(backendLogoutUrl, {
    method: "GET",
    headers: {
      cookie: incomingCookie,
    },
    redirect: "manual",
    cache: "no-store",
    credentials: "include",
  });

  const location = backendRes.headers.get("location");

  if (!location) {
    const text = await backendRes.text().catch(() => "");
    return NextResponse.json(
      {
        message: "Backend logout did not return redirect location",
        status: backendRes.status,
        body: text,
      },
      { status: 500 }
    );
  }

  const response = NextResponse.redirect(location, 302);
  const setCookies = getSetCookies(backendRes.headers);

  response.cookies.set("access_token", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  response.cookies.set("refresh_token", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  response.cookies.set("id_token", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  response.cookies.set("kaistai_session", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return withSetCookies(response, setCookies);
}
