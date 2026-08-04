import { NextRequest, NextResponse } from "next/server";

const CSV_FILENAMES = new Set([
  "student-answers.csv",
  "correct-answers.csv",
]);

type Context = {
  params: Promise<{ id: string; quizId: string; filename: string }>;
};

export async function GET(req: NextRequest, { params }: Context) {
  const { id, quizId, filename } = await params;

  if (!/^\d+$/.test(id) || !/^\d+$/.test(quizId) || !CSV_FILENAMES.has(filename)) {
    return NextResponse.json({ detail: "Invalid CSV export path" }, { status: 400 });
  }

  const rawBaseUrl =
    process.env.BACKEND_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_BASE_URL;
  if (!rawBaseUrl) {
    return NextResponse.json(
      { detail: "Backend base URL is not configured" },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      `${rawBaseUrl.replace(/\/+$/, "")}/api/v1/admin/contests/${id}/prelim-quizzes/${quizId}/exports/${filename}`,
      {
        method: "GET",
        headers: {
          cookie: req.headers.get("cookie") ?? "",
          accept: "text/csv",
        },
        cache: "no-store",
        redirect: "manual",
      }
    );
    const body = await response.arrayBuffer();
    const headers = new Headers({
      "cache-control": "no-store, private",
      "content-type": response.headers.get("content-type") ?? "text/csv; charset=utf-8",
    });
    const disposition = response.headers.get("content-disposition");
    if (disposition) headers.set("content-disposition", disposition);

    return new NextResponse(body, { status: response.status, headers });
  } catch (error) {
    return NextResponse.json(
      {
        detail: error instanceof Error ? error.message : "CSV export download failed",
      },
      { status: 502 }
    );
  }
}
