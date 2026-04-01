"use client";

import { useMutation } from "@tanstack/react-query";
import { startPrelimQuiz } from "@/lib/api/prelimQuiz.client";
import type { QuizType } from "@/components/contest/prelim/types";

export function useStartPrelimQuiz() {
  return useMutation({
    mutationFn: ({
      contestId,
      quizType,
    }: {
      contestId: number | string;
      quizType: QuizType;
    }) =>
      startPrelimQuiz(contestId, {
        quiz_type: quizType,
      }),
  });
}