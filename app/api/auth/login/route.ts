import { NextRequest, NextResponse } from "next/server";

function getSafeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  if (next.startsWith("/login-required")) {
    try {
      return getSafeNext(new URL(next, "http://local").searchParams.get("next"));
    } catch {
      return "/";
    }
  }
  return next;
}

function getPublicOrigin(fallback: string) {
  const redirectUri = process.env.KEYCLOAK_REDIRECT_URI;
  if (!redirectUri) return fallback;

  try {
    return new URL(redirectUri).origin;
  } catch {
    return fallback;
  }
}

export async function GET(req: NextRequest) {
  const base = process.env.BACKEND_BASE_URL;
  if (!base) {
    return NextResponse.json(
      { message: "BACKEND_BASE_URL is not set" },
      { status: 500 }
    );
  }

  const safeNext = getSafeNext(req.nextUrl.searchParams.get("next"));
  const target = new URL(base + "/api/v1/auth/login");
  target.searchParams.set(
    "next",
    new URL(safeNext, getPublicOrigin(req.nextUrl.origin)).toString()
  );

  const res = NextResponse.redirect(target);
  res.cookies.set("login_next", safeNext, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  return res;
}
