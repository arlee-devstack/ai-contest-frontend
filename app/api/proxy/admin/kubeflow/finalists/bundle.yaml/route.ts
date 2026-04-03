import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/apiFetch.server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const contest_id = searchParams.get("contest_id");
  const gpu_quota = searchParams.get("gpu_quota") ?? "1";
  const use_gpu = searchParams.get("use_gpu") ?? "true";
  const admin_owner = searchParams.get("admin_owner") ?? "admin@example.com";

  const qs = new URLSearchParams();
  if (contest_id) qs.set("contest_id", contest_id);
  qs.set("gpu_quota", gpu_quota);
  qs.set("use_gpu", use_gpu);
  qs.set("admin_owner", admin_owner);

  const res = await apiFetch<string>(
    `/admin/kubeflow/finalists/bundle.yaml?${qs.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/x-yaml, text/yaml, text/plain, */*",
      },
    }
  );

  if (!res.ok) {
    return NextResponse.json(
      {
        detail:
          res.error?.detail ||
          res.error?.message ||
          "Failed to download kubeflow bundle",
      },
      { status: res.status || 500 }
    );
  }

  const text = res.data;

  return new NextResponse(text, {
    status: 200,
    headers: {
      "Content-Type": "application/x-yaml; charset=utf-8",
      "Content-Disposition": `attachment; filename="kubeflow-finalists-c${contest_id ?? "all"}.yaml"`,
    },
  });
}