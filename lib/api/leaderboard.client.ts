import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type LeaderboardScope = "PUBLIC" | "PRIVATE" | "FINAL";

export type LeaderboardEntry = {
  rank: number;
  leaderboard_id?: number;
  contest_id: number;
  team_id: number;
  team_name: string;
  scope: LeaderboardScope;
  best_score: number | null;
  public_score: number | null;
  private_score: number | null;
  final_score: number | null;
  public_leaderboard_id: number | null;
  private_leaderboard_id: number | null;
  final_leaderboard_id: number | null;
  public_submission_id: number | null;
  private_submission_id: number | null;
  final_submission_id: number | null;
  best_submission_id?: number | null;
  last_scored_at: string | null;
  updated_at: string;
};

export type LeaderboardListResponse = {
  contest_id: number;
  scope: LeaderboardScope;
  total: number;
  items: LeaderboardEntry[];
};

export async function fetchLeaderboard(params: {
  contestId: number;
  scope: LeaderboardScope;
}): Promise<LeaderboardListResponse> {
  const search = new URLSearchParams();
  search.set("scope", params.scope);

  return apiFetchClient<LeaderboardListResponse>(
    `/api/proxy/leaderboards/contests/${params.contestId}?${search.toString()}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
}
