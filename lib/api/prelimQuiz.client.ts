"use client";

import { apiFetchClient } from "./apiFetch.client";
import {
  DEFAULT_STUDENT_QUESTION_POINTS,
  DEFAULT_STUDENT_QUIZ_DURATION_SECONDS,
  type QuizType,
  SavePrelimAnswerResponse,
  StudentPrelimQuizAccess,
  StudentPrelimQuizStartResponse,
  StudentPrelimQuizSubmission,
  StudentPrelimQuestionNavigationResponse,
  SubmitPrelimQuizResponse,
} from "@/components/contest/prelim/types";

function positiveIntegerOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : fallback;
}

export function normalizePrelimQuizStartResponse(
  response: StudentPrelimQuizStartResponse
): StudentPrelimQuizStartResponse {
  return {
    ...response,
    duration_seconds: positiveIntegerOr(
      response.duration_seconds,
      DEFAULT_STUDENT_QUIZ_DURATION_SECONDS
    ),
    current_question: response.current_question
      ? {
          ...response.current_question,
          points: positiveIntegerOr(
            response.current_question.points,
            DEFAULT_STUDENT_QUESTION_POINTS
          ),
        }
      : null,
  };
}

/**
 * 학생용 예선 퀴즈 API (BFF 경유)
 *
 * 프론트는 백엔드를 직접 호출하지 않고
 * /api/proxy/... 만 호출한다.
 */

export async function getPrelimQuizAccess(
  contestId: number | string,
  quizType: QuizType
) {
  const response = await apiFetchClient<StudentPrelimQuizAccess>(
    `/api/proxy/contests/${contestId}/prelim-quizzes/access?quizType=${quizType}`,
    { method: "GET" }
  );

  return {
    ...response,
    duration_seconds: positiveIntegerOr(
      response.duration_seconds,
      DEFAULT_STUDENT_QUIZ_DURATION_SECONDS
    ),
  };
}

export async function startPrelimQuiz(
  contestId: number | string,
  payload: {
    quiz_type: QuizType;
  }
) {
  const response = await apiFetchClient<StudentPrelimQuizStartResponse>(
    `/api/proxy/contests/${contestId}/prelim-quizzes/start`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );

  return normalizePrelimQuizStartResponse(response);
}

export async function savePrelimAnswer(
  submissionId: number | string,
  questionId: number | string,
  payload: {
    choice_ids: number[];
  }
) {
  const response = await apiFetchClient<SavePrelimAnswerResponse>(
    `/api/proxy/prelim-quizzes/submissions/${submissionId}/answers/${questionId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );

  return {
    ...response,
    current_question: response.current_question
      ? {
          ...response.current_question,
          points: positiveIntegerOr(
            response.current_question.points,
            DEFAULT_STUDENT_QUESTION_POINTS
          ),
        }
      : null,
  };
}

export async function submitPrelimQuiz(
  submissionId: number | string,
  options?: {
    autoSubmit?: boolean;
  }
) {
  const autoSubmit = options?.autoSubmit === true;

  return apiFetchClient<SubmitPrelimQuizResponse>(
    `/api/proxy/prelim-quizzes/submissions/${submissionId}/submit${
      autoSubmit ? "?auto_submit=true" : ""
    }`,
    {
      method: "POST",
    }
  );
}

export async function getPrelimQuizSubmission(
  submissionId: number | string
) {
  const response = await apiFetchClient<StudentPrelimQuizSubmission>(
    `/api/proxy/prelim-quizzes/submissions/${submissionId}`,
    { method: "GET" }
  );

  return {
    ...response,
    current_question: response.current_question
      ? {
          ...response.current_question,
          points: positiveIntegerOr(
            response.current_question.points,
            DEFAULT_STUDENT_QUESTION_POINTS
          ),
        }
      : null,
  };
}

export async function navigatePrelimQuizQuestion(
  submissionId: number | string,
  questionIndex: number
) {
  const response =
    await apiFetchClient<StudentPrelimQuestionNavigationResponse>(
      `/api/proxy/prelim-quizzes/submissions/${submissionId}/questions/${questionIndex}`,
      { method: "GET" }
    );

  return {
    ...response,
    current_question: response.current_question
      ? {
          ...response.current_question,
          points: positiveIntegerOr(
            response.current_question.points,
            DEFAULT_STUDENT_QUESTION_POINTS
          ),
        }
      : null,
  };
}
