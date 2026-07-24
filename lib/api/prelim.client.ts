"use client";

import { apiFetchClient } from "./apiFetch.client";
import {
  DEFAULT_PRELIM_QUESTION_POINTS,
  DEFAULT_PRELIM_QUIZ_DURATION_SECONDS,
  positiveIntegerOr,
  ApiPrelimQuestion,
  ApiPrelimQuiz,
  ApiQuizType,
  SavePrelimQuizPayload,
  PrelimQuizAnalytics,
} from "@/components/admin/prelim/types";

const BASE = "/api/proxy/admin/contests";

function withQuestionDefaults<T extends { points?: number | null }>(question: T) {
  return {
    ...question,
    points: positiveIntegerOr(question.points, DEFAULT_PRELIM_QUESTION_POINTS),
  };
}

function withQuizDefaults<T extends {
  duration_seconds?: number | null;
  questions: { points?: number | null }[];
}>(quiz: T) {
  return {
    ...quiz,
    duration_seconds: positiveIntegerOr(
      quiz.duration_seconds,
      DEFAULT_PRELIM_QUIZ_DURATION_SECONDS
    ),
    questions: quiz.questions.map(withQuestionDefaults),
  };
}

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
    duration_seconds: number;
    is_active: boolean;
    questions: {
      question_text: string;
      image_key?: string | null;
      image_url?: string | null;
      order_no: number;
      points: number;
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
      body: JSON.stringify(withQuizDefaults(payload)),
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
      body: JSON.stringify(withQuizDefaults(payload)),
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
    points: number;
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
      body: JSON.stringify(withQuestionDefaults(payload)),
    }
  );
}
export async function deletePrelimQuizSubmission(
  contestId: number,
  quizId: number,
  submissionId: number
): Promise<void> {
  await apiFetchClient<void>(
    BASE + "/" + contestId + "/prelim-quizzes/" + quizId + "/submissions/" + submissionId,
    { method: "DELETE" }
  );
}

export async function getPrelimQuizAnalytics(contestId: number, quizId: number) {
  return apiFetchClient<PrelimQuizAnalytics>(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}/analytics`,
    { method: "GET" }
  );
}
