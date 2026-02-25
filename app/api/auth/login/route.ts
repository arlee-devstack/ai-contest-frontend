import { NextResponse } from "next/server";

export async function GET() {
  const base = process.env.BACKEND_BASE_URL;
  if (!base) {
    return NextResponse.json(
      { message: "BACKEND_BASE_URL is not set" },
      { status: 500 }
    );
  }

  const target = `${base}/api/v1/auth/login`;
  return NextResponse.redirect(target);
}