// lib/api/submission.ts
import { apiFetchClient } from "@/lib/api/apiFetch.client";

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
  private_score: number | null;
  final_score: number | null;
};

export type CreateSubmissionResponse = {
  id?: number;
  submission_id?: number;
  message?: string;
  status?: string;
};

export type DailySubmissionLimit = {
  window_date: string;
  used_count: number;
  base_limit: number;
  bonus_count: number;
  effective_limit: number;
  remaining_count: number;
};

export async function getDailySubmissionLimit(params: {
  contestId: number;
  teamId: number;
}): Promise<DailySubmissionLimit> {
  const { contestId, teamId } = params;

  return apiFetchClient<DailySubmissionLimit>(
    `/api/proxy/submissions/contests/${contestId}/teams/${teamId}/daily-limit`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}

export async function getSubmissionHistory(params: {
  contestId: number;
  teamId: number;
}): Promise<SubmissionHistoryItem[]> {
  const { contestId, teamId } = params;

  const payload = await apiFetchClient<unknown>(
    `/api/proxy/submissions/contests/${contestId}/teams/${teamId}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return Array.isArray(payload) ? (payload as SubmissionHistoryItem[]) : [];
}

export async function createSubmission(params: {
  contestId: number;
  teamId: number;
}): Promise<CreateSubmissionResponse> {
  const { contestId, teamId } = params;

  return apiFetchClient<CreateSubmissionResponse>(
    `/api/proxy/submissions/contests/${contestId}/teams/${teamId}`,
    {
      method: "POST",
    }
  );
}
