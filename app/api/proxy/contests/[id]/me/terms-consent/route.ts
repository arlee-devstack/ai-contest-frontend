import { NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type Ctx = {
  params: Promise<{ id: string }>;
};

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;

  const result = await apiFetch(`/contests/${id}/me/terms-consent`, {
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
