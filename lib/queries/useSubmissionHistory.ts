"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getSubmissionHistory,
  type SubmissionHistoryItem,
} from "@/lib/api/submission";

export function useSubmissionHistory(
  contestId?: number,
  teamId?: number,
  enablePolling?: boolean
) {
  return useQuery<SubmissionHistoryItem[]>({
    queryKey: ["submission-history", contestId, teamId],
    queryFn: () =>
      getSubmissionHistory({
        contestId: contestId!,
        teamId: teamId!,
      }),
    enabled: !!contestId && !!teamId,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: enablePolling ? 20000 : false,
  });
}