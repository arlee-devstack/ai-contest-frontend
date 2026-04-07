"use client";

import { useQuery } from "@tanstack/react-query";
import { getQnaDetail } from "@/lib/api/qna.client";

export function useQnaDetail(questionId?: number) {
  return useQuery({
    queryKey: ["qna-detail", questionId],
    queryFn: () => {
      if (!questionId) {
        throw new Error("questionId가 없습니다.");
      }
      return getQnaDetail(questionId);
    },
    enabled: !!questionId,
  });
}