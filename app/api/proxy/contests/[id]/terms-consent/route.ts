import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type Ctx = {
  params: Promise<{ id: string }>;
};

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json();

  const result = await apiFetch(`/contests/${id}/terms-consent`, {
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

  return withSetCookies(NextResponse.json(result.data), result.setCookies);
}
