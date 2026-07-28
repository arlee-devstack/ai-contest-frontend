import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

export const runtime = "nodejs";

type Ctx = {
  params: Promise<{ id: string }>;
};

type KubeflowSampleUploadResponse = {
  contest_id: number;
  url: string;
  key: string;
  filename: string;
  content_type: string;
  size: number;
};

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const formData = await req.formData();

  const result = await apiFetch<KubeflowSampleUploadResponse>(
    "/admin/contests/" + id + "/kubeflow-sample/upload",
    {
      method: "POST",
      auth: true,
      body: formData,
      headers: {},
    }
  );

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