"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getDailySubmissionLimit,
  type DailySubmissionLimit,
} from "@/lib/api/submission";

export function useDailySubmissionLimit(
  contestId?: number,
  teamId?: number,
  refetchKey?: number
) {
  return useQuery<DailySubmissionLimit>({
    queryKey: ["daily-submission-limit", contestId, teamId, refetchKey],
    queryFn: () =>
      getDailySubmissionLimit({
        contestId: contestId!,
        teamId: teamId!,
      }),
    enabled: !!contestId && !!teamId,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
