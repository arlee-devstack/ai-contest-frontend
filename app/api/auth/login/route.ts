import { NextRequest, NextResponse } from "next/server";

function getSafeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

export async function GET(req: NextRequest) {
  const base = process.env.BACKEND_BASE_URL;
  if (!base) {
    return NextResponse.json(
      { message: "BACKEND_BASE_URL is not set" },
      { status: 500 }
    );
  }

  const target = `${base}/api/v1/auth/login`;
  const res = NextResponse.redirect(target);
  res.cookies.set("login_next", getSafeNext(req.nextUrl.searchParams.get("next")), {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  return res;
}
