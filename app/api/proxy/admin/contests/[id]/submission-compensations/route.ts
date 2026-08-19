import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;

  const result = await apiFetch(`/admin/contests/${id}/submission-compensations`, {
    method: "GET",
    auth: true,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;

  let body: Awaited<ReturnType<NextRequest["json"]>>;
  try {
    body = await req.json();
  } catch (error) {
    console.error("[admin submission-compensations proxy] invalid POST body", error);
    return NextResponse.json({ detail: "Invalid request body" }, { status: 400 });
  }

  const result = await apiFetch(`/admin/contests/${id}/submission-compensations`, {
    method: "POST",
    auth: true,
    body,
  });

  if (!result.ok) {
    return withSetCookies(
      NextResponse.json(result.error, { status: result.status || 500 }),
      result.setCookies
    );
  }
  return withSetCookies(
    NextResponse.json(result.data, { status: 201 }),
    result.setCookies
  );
}
