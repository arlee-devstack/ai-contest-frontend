"use client";

import { ApiError, apiFetchClient, apiFetchRawClient } from "./apiFetch.client";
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

export type PrelimQuizCsvType = "student-answers" | "correct-answers";

const PRELIM_QUIZ_CSV_FALLBACK_FILENAMES: Record<PrelimQuizCsvType, string> = {
  "student-answers": "student_answers.csv",
  "correct-answers": "correct_answers.csv",
};

function getContentDispositionFilename(disposition: string | null) {
  if (!disposition) return null;

  const encodedMatch = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // 잘못 인코딩된 filename*은 일반 filename 또는 기본 파일명으로 대체한다.
    }
  }

  return disposition.match(/filename\s*=\s*"([^"]+)"/i)?.[1]
    ?? disposition.match(/filename\s*=\s*([^;]+)/i)?.[1]?.trim()
    ?? null;
}

export async function downloadPrelimQuizCsv(
  contestId: number,
  quizId: number,
  type: PrelimQuizCsvType
) {
  const response = await apiFetchRawClient(
    `${BASE}/${contestId}/prelim-quizzes/${quizId}/exports/${type}.csv`,
    { method: "GET", logoutOnUnauthorized: false }
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
    throw new ApiError(response.status, payload);
  }

  const blob = await response.blob();
  const filename =
    getContentDispositionFilename(response.headers.get("content-disposition"))
    || PRELIM_QUIZ_CSV_FALLBACK_FILENAMES[type];
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  try {
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.URL.revokeObjectURL(url);
  }
}

export async function downloadPrelimScoresExcel(contestId: number) {
  const response = await apiFetchRawClient(
    `${BASE}/${contestId}/exports/prelim-scores.xlsx`,
    { method: "GET", logoutOnUnauthorized: false }
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
    throw new ApiError(response.status, payload);
  }

  const blob = await response.blob();
  const filename =
    getContentDispositionFilename(response.headers.get("content-disposition"))
    || "prelim-scores.xlsx";
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  try {
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.URL.revokeObjectURL(url);
  }
}

export async function downloadPrelimQuizExcel(
  contestId: number,
  type: PrelimQuizCsvType
) {
  const response = await apiFetchRawClient(
    `${BASE}/${contestId}/prelim-quizzes/exports/${type}.xlsx`,
    { method: "GET", logoutOnUnauthorized: false }
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
    throw new ApiError(response.status, payload);
  }

  const blob = await response.blob();
  const filename =
    getContentDispositionFilename(response.headers.get("content-disposition"))
    || `${type}.xlsx`;
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  try {
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.URL.revokeObjectURL(url);
  }
}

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
