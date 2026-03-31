import "server-only";
import { apiFetch } from "@/lib/api/apiFetch.server";
import type { PrelimQuiz } from "@/components/admin/prelim/types";

export async function getAdminPrelimQuizServer(quizId: number) {
  return apiFetch<PrelimQuiz>(
    `/admin/contests/admin/prelim-quizzes/${quizId}`,
    { method: "GET" }
  );
}