"use client";

import { useQuery } from "@tanstack/react-query";
import { getQnaList } from "@/lib/api/qna.client";

export function useQnaList(contestId?: number | null) {
  return useQuery({
    queryKey: ["qna", "list", contestId ?? null],
    queryFn: () => getQnaList(contestId!),
    enabled: Number.isInteger(contestId) && contestId! > 0,
  });
}
