import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const page = searchParams.get("page") ?? "1";
  const pageSize = searchParams.get("page_size") ?? "10";
  const search = searchParams.get("search") ?? "";

  const query = new URLSearchParams({
    page,
    page_size: pageSize,
  });

  if (search.trim()) {
    query.set("search", search.trim());
  }

  const result = await apiFetch(`/notices?${query.toString()}`, {
    method: "GET",
    auth: false,
  });

  if (!result.ok) {
    return NextResponse.json(
      { message: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json(result.data);
}