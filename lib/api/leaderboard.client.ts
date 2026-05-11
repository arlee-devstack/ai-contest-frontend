import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type LeaderboardScope = "PUBLIC" | "PRIVATE";

export type LeaderboardEntry = {
  rank: number;
  leaderboard_id: number;
  contest_id: number;
  team_id: number;
  team_name: string;
  scope: LeaderboardScope;
  best_submission_id: number | null;
  best_score: number | null;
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
