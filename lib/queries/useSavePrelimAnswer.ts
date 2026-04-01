"use client";

import { useMutation } from "@tanstack/react-query";
import { savePrelimAnswer } from "@/lib/api/prelimQuiz.client";

export function useSavePrelimAnswer() {
  return useMutation({
    mutationFn: ({
      submissionId,
      questionId,
      choiceId,
    }: {
      submissionId: number | string;
      questionId: number | string;
      choiceId: number;
    }) =>
      savePrelimAnswer(submissionId, questionId, {
        choice_id: choiceId,
      }),
  });
}