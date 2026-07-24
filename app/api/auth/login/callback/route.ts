import { NextRequest, NextResponse } from "next/server";
import { getSetCookies, withSetCookies } from "@/lib/api/apiFetch.server";

function getPublicOrigin(fallback: string) {
  const redirectUri = process.env.KEYCLOAK_REDIRECT_URI;
  if (!redirectUri) return fallback;

  try {
    return new URL(redirectUri).origin;
  } catch {
    return fallback;
  }
}

function getSafePathNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  if (next.startsWith("/login-required")) {
    try {
      return getSafePathNext(new URL(next, "http://local").searchParams.get("next"));
    } catch {
      return "/";
    }
  }
  return next;
}

function getSafeCallbackNext(next: string | null, origin: string) {
  if (!next) return "/";
  if (next.startsWith("/") && !next.startsWith("//")) return getSafePathNext(next);

  try {
    const url = new URL(next);
    if (url.origin !== origin) return "/";
    return getSafePathNext(url.pathname + url.search + url.hash);
  } catch {
    return "/";
  }
}

export async function GET(req: NextRequest) {
  const base = process.env.BACKEND_BASE_URL!;
  const code = req.nextUrl.searchParams.get("code");
  const next =
    req.nextUrl.searchParams.get("next") ??
    req.cookies.get("login_next")?.value ??
    "/";

  if (!code) {
    return NextResponse.json({ message: "Missing code" }, { status: 400 });
  }

  const tokenRes = await fetch(base + "/api/v1/auth/callback?code=" + encodeURIComponent(code), {
    method: "GET",
    headers: {
      cookie: req.headers.get("cookie") ?? "",
    },
    cache: "no-store",
    credentials: "include",
    redirect: "manual",
  });

  if (tokenRes.status < 300 || tokenRes.status >= 400) {
    return NextResponse.json({ message: "Token exchange failed" }, { status: 500 });
  }

  const setCookies = getSetCookies(tokenRes.headers);

  const publicOrigin = getPublicOrigin(req.nextUrl.origin);
  const safeNext = getSafeCallbackNext(next, publicOrigin);
  const res = NextResponse.redirect(new URL(safeNext, publicOrigin));
  res.cookies.delete("login_next");

  return withSetCookies(res, setCookies);
}
