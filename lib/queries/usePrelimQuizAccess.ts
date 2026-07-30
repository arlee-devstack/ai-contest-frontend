"use client";

import { useQuery } from "@tanstack/react-query";
import { getPrelimQuizAccess } from "@/lib/api/prelimQuiz.client";
import type { QuizType } from "@/components/contest/prelim/types";

export function usePrelimQuizAccess(
  contestId: number | string,
  quizType: QuizType,
  enabled = true
) {
  return useQuery({
    queryKey: ["prelim-quiz-access", contestId, quizType],
    queryFn: () => getPrelimQuizAccess(contestId, quizType),
    enabled: enabled && !!contestId && !!quizType,
    staleTime: 0,
  });
}
