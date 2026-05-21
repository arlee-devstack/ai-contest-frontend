"use client";

import { useMutation } from "@tanstack/react-query";
import { savePrelimAnswer } from "@/lib/api/prelimQuiz.client";

export function useSavePrelimAnswer() {
  return useMutation({
    mutationFn: ({
      submissionId,
      questionId,
      choiceIds,
    }: {
      submissionId: number | string;
      questionId: number | string;
      choiceIds: number[];
    }) =>
      savePrelimAnswer(submissionId, questionId, {
        choice_ids: choiceIds,
      }),
  });
}
