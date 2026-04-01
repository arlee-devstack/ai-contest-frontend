"use client";

import { useMutation } from "@tanstack/react-query";
import { submitPrelimQuiz } from "@/lib/api/prelimQuiz.client";

export function useSubmitPrelimQuiz() {
  return useMutation({
    mutationFn: ({
      submissionId,
      autoSubmit,
    }: {
      submissionId: number | string;
      autoSubmit?: boolean;
    }) =>
      submitPrelimQuiz(submissionId, {
        autoSubmit,
      }),
  });
}