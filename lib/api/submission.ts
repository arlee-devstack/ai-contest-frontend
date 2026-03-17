// lib/api/submission.ts

export type SubmissionBackendStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCESS"
  | "FAILED";

export type SubmissionHistoryItem = {
  id: number;
  contest_id: number;
  team_id: number;
  user_id: number;
  filename: string;
  storage_path: string;
  status: SubmissionBackendStatus;
  submitted_at: string;
  scoring_started_at: string | null;
  scoring_finished_at: string | null;
  error_message: string | null;
  public_score: number | null;
};

export type CreateSubmissionResponse = {
  id?: number;
  submission_id?: number;
  message?: string;
  status?: string;
};

export async function getSubmissionHistory(params: {
  contestId: number;
  teamId: number;
}): Promise<SubmissionHistoryItem[]> {
  const { contestId, teamId } = params;

  const res = await fetch(
    `/api/proxy/submissions/contests/${contestId}/teams/${teamId}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  const payload: unknown = isJson
    ? await res.json().catch(() => [])
    : await res.text().catch(() => null);

  if (!res.ok) {
    const errorMessage =
      typeof payload === "string"
        ? payload
        : (payload as { detail?: unknown; message?: string })?.message ||
          JSON.stringify((payload as { detail?: unknown })?.detail) ||
          "제출 기록 조회 실패";

    throw new Error(errorMessage);
  }

  return Array.isArray(payload) ? (payload as SubmissionHistoryItem[]) : [];
}

export async function createSubmission(params: {
  contestId: number;
  teamId: number;
}): Promise<CreateSubmissionResponse> {
  const { contestId, teamId } = params;

  const res = await fetch(
    `/api/proxy/submissions/contests/${contestId}/teams/${teamId}`,
    {
      method: "POST",
      credentials: "include",
    }
  );

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  const payload: unknown = isJson
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const errorMessage =
      typeof payload === "string"
        ? payload
        : (payload as { detail?: unknown; message?: string })?.message ||
          JSON.stringify((payload as { detail?: unknown })?.detail) ||
          "제출 요청 실패";

    throw new Error(errorMessage);
  }

  return (payload ?? {}) as CreateSubmissionResponse;
}