"use client";

import { useQuery } from "@tanstack/react-query";
import { getPrelimLeaderboard } from "@/lib/api/prelimLeaderboard.client";

export function usePrelimLeaderboard(contestId?: number) {
  return useQuery({
    queryKey: ["prelim-leaderboard", contestId],
    queryFn: () => getPrelimLeaderboard(contestId!),
    enabled: Number.isFinite(contestId) && !!contestId,
    staleTime: 30 * 1000,
  });
}