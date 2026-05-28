"use client";

import { apiFetchClient } from "./apiFetch.client";
import type {
  ApiPrelimQuestion,
  ApiPrelimQuiz,
  ApiQuizType,
  SavePrelimQuizPayload,
  PrelimQuizAnalytics,
} from "@/components/admin/prelim/types";

const BASE = "/api/proxy/admin/contests";

export async function listPrelimQuizzes(contestId: number) {
  return apiFetchClient<ApiPrelimQuiz[]>(
    `${BASE}/${contestId}/prelim-quizzes`,
    { method: "GET" }
  );
}

export async function createPrelimQuiz(
  contestId: number,
  payload: {
    quiz_type: ApiQuizType;
    title: string;
    description: string;
    is_active: boolean;
    questions: {
      question_text: string;
      image_key?: string | null;
      image_url?: string | null;
      order_no: number;
      choices: {
        choice_text: string;
        order_no: number;
        is_correct: boolean;
      }[];
    }[];
  }
) {
  return apiFetchClient<ApiPrelimQuiz>(
    `${BASE}/${contestId}/prelim-quizzes`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function getPrelimQuiz(contestId: number, quizId: number) {
  return apiFetchClient<ApiPrelimQuiz>(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}`,
    { method: "GET" }
  );
}

export async function updatePrelimQuiz(
  contestId: number,
  quizId: number,
  payload: SavePrelimQuizPayload
) {
  return apiFetchClient<ApiPrelimQuiz>(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function deletePrelimQuiz(contestId: number, quizId: number) {
  return apiFetchClient<void>(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}`,
    { method: "DELETE" }
  );
}

export async function listPrelimQuestions(contestId: number, quizId: number) {
  return apiFetchClient<ApiPrelimQuestion[]>(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}/questions`,
    { method: "GET" }
  );
}

export async function createPrelimQuestion(
  contestId: number,
  quizId: number,
  payload: {
    question_text: string;
    image_key?: string | null;
    image_url?: string | null;
    order_no: number;
    choices: {
      choice_text: string;
      order_no: number;
      is_correct: boolean;
    }[];
  }
) {
  return apiFetchClient(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}/questions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}
export async function getPrelimQuizAnalytics(contestId: number, quizId: number) {
  return apiFetchClient<PrelimQuizAnalytics>(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}/analytics`,
    { method: "GET" }
  );
}
