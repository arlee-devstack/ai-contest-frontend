import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const base = process.env.BACKEND_BASE_URL!;
  const code = req.nextUrl.searchParams.get("code");
  const next = req.cookies.get("login_next")?.value ?? "/";

  if (!code) {
    return NextResponse.json({ message: "Missing code" }, { status: 400 });
  }

  // 🔥 1. 백엔드에 code 전달해서 토큰 교환
  const tokenRes = await fetch(`${base}/api/v1/auth/callback?code=${code}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    return NextResponse.json({ message: "Token exchange failed" }, { status: 500 });
  }

  const data = await tokenRes.json();
  const { access_token } = data;

  if (!access_token) {
    return NextResponse.json({ message: "No token received" }, { status: 500 });
  }

  // 🔥 2. Next 도메인에 httpOnly 쿠키 저장
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const res = NextResponse.redirect(new URL(safeNext, req.url));

  res.cookies.set("access_token", access_token, {
    httpOnly: true,
    secure: false, // production에서는 true
    sameSite: "lax",
    path: "/",
  });
  res.cookies.delete("login_next");

  return res;
}
