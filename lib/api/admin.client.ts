import { apiFetchClient } from "@/lib/api/apiFetch.client";
import type { DescriptionFormat } from "@/lib/api/contests.client";

export type AdminContestRow = {
  id: number;
  slug: string;
  title: string;
  period: string;
  status: string | null;
  is_active: boolean;
};

type ContestApiRow = {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  start_at: string | null;
  end_at: string | null;
  status: string | null;
  is_active: boolean;
};

export type ContestWritePayload = {
  slug: string;
  title: string;
  poster_url?: string | null;
  summary: string | null;
  description: string | null;
  description_format: DescriptionFormat;
  opened_at: string | null;
  registration_deadline_at: string | null;
  has_preliminary: boolean;
  has_preliminary_labeling: boolean;
  preliminary_start_at: string | null;
  preliminary_end_at: string | null;
  preliminary_result_at: string | null;
  preliminary_rules: string | null;
  preliminary_labeling_url: string | null;
  final_start_at: string | null;
  final_end_at: string | null;
  final_result_at: string | null;
  final_rules: string | null;
  uses_kubeflow?: boolean;
  start_at?: string | null;
  end_at?: string | null;
  is_active: boolean;
  higher_is_better: boolean;
  submission_limit_count: number;
  submission_limit_reset_time: string;
  terms_title: string | null;
  terms_content: string | null;
  terms_version: string;
};

export type ContestPosterUploadResponse = { url: string; key: string; filename: string; content_type: string; size: number };
export type KubeflowSampleUploadResponse = {
  contest_id: number;
  url: string;
  key: string;
  filename: string;
  content_type: string;
  size: number;
};

export async function uploadContestPoster(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetchClient<ContestPosterUploadResponse>("/api/uploads/contest-poster", { method: "POST", body: formData });
}

export async function uploadKubeflowSample(contestId: number | string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetchClient<KubeflowSampleUploadResponse>(
    "/api/proxy/admin/contests/" + contestId + "/kubeflow-sample/upload",
    { method: "POST", body: formData }
  );
}

export type ListAdminContestsResponse = {
  items: AdminContestRow[];
  total: number;
};

function formatDate(iso: string) {
  // "2026-02-25T14:10:41" -> "2026-02-25"
  return iso?.slice(0, 10) ?? "-";
}

function formatPeriod(start?: string | null, end?: string | null) {
  return `${start ? formatDate(start) : "-"} ~ ${end ? formatDate(end) : "-"}`;
}

export async function listAdminContests(params: {
  q?: string;
  page: number;
  pageSize: number;
}): Promise<ListAdminContestsResponse> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q); // 백엔드가 q를 지원 안 하면 무시될 수 있음
  // ⚠️ 백엔드가 page/pageSize를 아직 지원 안 하면 프론트에서 자를 거임
  // sp.set("page", String(params.page));
  // sp.set("pageSize", String(params.pageSize));

  const data = await apiFetchClient<ContestApiRow[]>(`/api/proxy/contests?${sp.toString()}`);

  // --- 프론트에서 검색(q) 필터 (백엔드가 q 미지원일 때도 동작) ---
  const filtered = params.q
    ? data.filter((c) => c.title?.toLowerCase().includes(params.q!.toLowerCase()))
    : data;

  // --- 프론트에서 페이지네이션 (백엔드가 페이징 미지원일 때도 동작) ---
  const total = filtered.length;
  const start = (params.page - 1) * params.pageSize;
  const end = start + params.pageSize;
  const paged = filtered.slice(start, end);

  return {
    total,
    items: paged.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      period: formatPeriod(c.start_at, c.end_at),
      status: c.status,
      is_active: c.is_active,
    })),
  };
}

export async function createAdminContest(payload: ContestWritePayload): Promise<{ id: number }> {
  return apiFetchClient<{ id: number }>("/api/proxy/admin/contests", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminContest(
  contestId: number | string,
  payload: ContestWritePayload
) {
  return apiFetchClient(`/api/proxy/admin/contests/${contestId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminContest(contestId: number | string) {
  return apiFetchClient<void>(`/api/proxy/admin/contests/${contestId}`, {
    method: "DELETE",
  });
}

export type SubmissionCompensation = {
  id: number;
  contest_id: number;
  team_id: number;
  team_name: string | null;
  compensation_date: string;
  bonus_count: number;
  reason: string | null;
  created_by: string | null;
  created_at: string;
};

export type SubmissionCompensationCreatePayload = {
  team_id: number;
  compensation_date: string;
  bonus_count: number;
  reason?: string | null;
};

export async function listSubmissionCompensations(
  contestId: number | string
): Promise<{ items: SubmissionCompensation[] }> {
  return apiFetchClient<{ items: SubmissionCompensation[] }>(
    `/api/proxy/admin/contests/${contestId}/submission-compensations`
  );
}

export async function createSubmissionCompensation(
  contestId: number | string,
  payload: SubmissionCompensationCreatePayload
): Promise<SubmissionCompensation> {
  return apiFetchClient<SubmissionCompensation>(
    `/api/proxy/admin/contests/${contestId}/submission-compensations`,
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export async function deleteSubmissionCompensation(
  contestId: number | string,
  compensationId: number | string
) {
  return apiFetchClient<void>(
    `/api/proxy/admin/contests/${contestId}/submission-compensations/${compensationId}`,
    { method: "DELETE" }
  );
}
