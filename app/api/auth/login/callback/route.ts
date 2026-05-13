import { NextRequest, NextResponse } from "next/server";
import { getSetCookies, withSetCookies } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  const base = process.env.BACKEND_BASE_URL!;
  const code = req.nextUrl.searchParams.get("code");
  const next = req.cookies.get("login_next")?.value ?? "/";

  if (!code) {
    return NextResponse.json({ message: "Missing code" }, { status: 400 });
  }

  const tokenRes = await fetch(`${base}/api/v1/auth/callback?code=${code}`, {
    method: "GET",
    headers: {
      cookie: req.headers.get("cookie") ?? "",
    },
    cache: "no-store",
    credentials: "include",
  });

  if (!tokenRes.ok) {
    return NextResponse.json({ message: "Token exchange failed" }, { status: 500 });
  }

  const setCookies = getSetCookies(tokenRes.headers);

  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const res = NextResponse.redirect(new URL(safeNext, req.url));
  res.cookies.delete("login_next");

  return withSetCookies(res, setCookies);
}
