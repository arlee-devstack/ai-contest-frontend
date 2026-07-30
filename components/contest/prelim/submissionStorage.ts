import type { QuizType } from "./types";

export interface StoredPrelimSubmission {
  submissionId: number;
  contestId: string;
  quizType: QuizType;
  userId: number;
}

export function getPrelimSubmissionStorageKey(
  contestId: number | string,
  quizType: QuizType,
  userId: number
) {
  return `prelimQuizSubmission:${contestId}:${quizType}:${userId}`;
}

export function readPrelimSubmission(
  contestId: number | string,
  quizType: QuizType,
  userId: number
): StoredPrelimSubmission | null {
  const key = getPrelimSubmissionStorageKey(contestId, quizType, userId);
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<StoredPrelimSubmission>;
    if (
      typeof value.submissionId !== "number" ||
      String(value.contestId) !== String(contestId) ||
      value.quizType !== quizType ||
      value.userId !== userId
    ) {
      sessionStorage.removeItem(key);
      return null;
    }
    return value as StoredPrelimSubmission;
  } catch {
    sessionStorage.removeItem(key);
    return null;
  }
}

export function writePrelimSubmission(
  contestId: number | string,
  quizType: QuizType,
  userId: number,
  submissionId: number
) {
  const value: StoredPrelimSubmission = {
    submissionId,
    contestId: String(contestId),
    quizType,
    userId,
  };
  sessionStorage.setItem(
    getPrelimSubmissionStorageKey(contestId, quizType, userId),
    JSON.stringify(value)
  );
}

export function removePrelimSubmission(
  contestId: number | string,
  quizType: QuizType,
  userId: number
) {
  sessionStorage.removeItem(
    getPrelimSubmissionStorageKey(contestId, quizType, userId)
  );
}
