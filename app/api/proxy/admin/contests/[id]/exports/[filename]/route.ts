import { NextRequest, NextResponse } from "next/server";

const EXPORT_FILENAMES = new Set([
  "participants.xlsx",
  "prelim-scores.xlsx",
  "final-scores.xlsx",
  "finalist-node-labels.xlsx",
]);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; filename: string }> }
) {
  const { id, filename } = await params;
  if (!/^\d+$/.test(id) || !EXPORT_FILENAMES.has(filename)) {
    return NextResponse.json({ detail: "Invalid export path" }, { status: 400 });
  }

  const rawBaseUrl =
    process.env.BACKEND_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
  if (!rawBaseUrl) {
    return NextResponse.json(
      { detail: "Backend base URL is not configured" },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      `${rawBaseUrl.replace(/\/+$/, "")}/api/v1/admin/contests/${id}/exports/${filename}`,
      {
        method: "GET",
        headers: {
          cookie: req.headers.get("cookie") ?? "",
          accept:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
        cache: "no-store",
        redirect: "manual",
      }
    );
    const body = await response.arrayBuffer();
    const headers = new Headers({
      "cache-control": "no-store, private",
      "content-type":
        response.headers.get("content-type") ??
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const disposition = response.headers.get("content-disposition");
    if (disposition) headers.set("content-disposition", disposition);

    return new NextResponse(body, {
      status: response.status,
      headers,
    });
  } catch (error) {
    return NextResponse.json(
      {
        detail:
          error instanceof Error ? error.message : "Export download failed",
      },
      { status: 502 }
    );
  }
}
