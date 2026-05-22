"use client";

import { useQuery } from "@tanstack/react-query";
import { getPrelimMyResult } from "@/lib/api/prelimMyResult.client";

export function usePrelimMyResult(contestId?: number, enabled = true) {
  return useQuery({
    queryKey: ["prelim-my-result", contestId],
    queryFn: () => getPrelimMyResult(contestId!),
    enabled: enabled && Number.isFinite(contestId) && !!contestId,
    staleTime: 30 * 1000,
  });
}
