import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

type Ctx = {
  params: Promise<{ id: string }>;
};

type UploadPrelimLabelingScoresResponse = {
  contest_id: number;
  filename: string;
  imported_count: number;
  updated_count: number;
  skipped_count: number;
  errors: {
    row_number: number;
    reason: string;
  }[];
};

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const formData = await req.formData();

  const result = await apiFetch<UploadPrelimLabelingScoresResponse>(
    `/admin/contests/${id}/prelim-labeling-scores/upload`,
    {
      method: "POST",
      auth: true,
      body: formData,
      headers: {},
    }
  );

  if (!result.ok) {
    return NextResponse.json(
      result.error ?? { message: "레이블링 점수 업로드에 실패했습니다." },
      { status: result.status || 500 }
    );
  }

  return NextResponse.json(result.data, { status: 200 });
}