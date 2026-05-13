export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSetCookies, withSetCookies } from "@/lib/api/apiFetch.server";

const BASE_URL =
  process.env.BACKEND_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const API_PREFIX = "/api/v1";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> } // ✅ params가 Promise
) {
  const { id } = await ctx.params;          // ✅ 여기서 await로 unwrap
  const formData = await req.formData();

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const res = await fetch(`${BASE_URL}${API_PREFIX}/contests/${id}/applications`, {
    method: "POST",
    body: formData,
    headers: {
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
    },
    credentials: "include",
  });

  const ct = res.headers.get("content-type") || "";
  const payload = ct.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  const setCookies = getSetCookies(res.headers);

  if (!res.ok) {
    return withSetCookies(
      NextResponse.json(payload, { status: res.status }),
      setCookies
    );
  }
  return withSetCookies(NextResponse.json(payload, { status: 200 }), setCookies);
}
