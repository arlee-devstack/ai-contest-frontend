import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type PrelimLeaderboardCategory = "AI" | "SPACE" | "LABELING" | "TOTAL";

export interface PrelimLeaderboardEntry {
  rank: number;
  team_id: number;
  team_name: string;
  quiz_type: PrelimLeaderboardCategory;
  score: number;
  correct_count: number;
  wrong_count: number;
  total_count: number;
  duration_seconds: number;
  submitted_at: string | null;
}

export interface PrelimMyTeamEntry {
  rank: number | null;
  team_id: number;
  team_name: string;
  quiz_type: PrelimLeaderboardCategory;
  score: number;
  correct_count: number;
  wrong_count: number;
  total_count: number;
  duration_seconds: number;
  submitted_at: string | null;
}

export interface PrelimMyTeamLeaderboard {
  team_id: number;
  team_name: string;
  AI: PrelimMyTeamEntry | null;
  SPACE: PrelimMyTeamEntry | null;
  LABELING?: PrelimMyTeamEntry | null;
  TOTAL: PrelimMyTeamEntry | null;
}

export interface PrelimLeaderboardResponse {
  contest_id: number;
  has_preliminary_labeling: boolean;
  leaderboards: {
    AI: PrelimLeaderboardEntry[];
    SPACE: PrelimLeaderboardEntry[];
    LABELING?: PrelimLeaderboardEntry[];
    TOTAL: PrelimLeaderboardEntry[];
  };
  my_team: PrelimMyTeamLeaderboard | null;
}

type ProxyResponse<T> = T | { data: T };

export interface PrelimLeaderboardMergedRow {
  rank: number;
  team_id: number;
  team_name: string;

  ai_score: number;
  ai_correct_count: number;
  ai_total_count: number;

  space_score: number;
  space_correct_count: number;
  space_total_count: number;

  labeling_score: number;

  total_score: number;
  total_correct_count: number;
  total_total_count: number;

  duration_seconds: number;
  submitted_at: string | null;
}

export async function getPrelimLeaderboard(contestId: number) {
  console.log("[getPrelimLeaderboard] contestId:", contestId);

  const res = await apiFetchClient<ProxyResponse<PrelimLeaderboardResponse>>(
    `/api/proxy/contests/${contestId}/prelim-leaderboard`,
    {
      method: "GET",
      credentials: "include",
    }
  );

  console.log("[getPrelimLeaderboard] response:", res);

  return "data" in res ? res.data : res;
}