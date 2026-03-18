"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchLeaderboard,
  type LeaderboardListResponse,
  type LeaderboardScope,
} from "@/lib/api/leaderboard.client";

export function useLeaderboard(params: {
  contestId: number;
  scope: LeaderboardScope;
  enabled?: boolean;
}) {
  const { contestId, scope, enabled = true } = params;

  return useQuery<LeaderboardListResponse>({
    queryKey: ["leaderboard", contestId, scope],
    queryFn: () => fetchLeaderboard({ contestId, scope }),
    enabled: !!contestId && enabled,
    staleTime: 10_000,
  });
}