

import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type UpdateQnaPayload = {
  title?: string;
  content?: string;
  is_private?: boolean;
};

export type CreateAnswerPayload = {
  content: string;
};


export async function updateQna(
  questionId: number,
  payload: UpdateQnaPayload
): Promise<QnaQuestionDetail> {
  return apiFetchClient<QnaQuestionDetail>(`/api/proxy/qna/${questionId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteQna(questionId: number): Promise<void> {
  await apiFetchClient<void>(`/api/proxy/qna/${questionId}`, {
    method: "DELETE",
  });
}

export async function getAdminQnaList(contestId?: number | null): Promise<QnaQuestionDetail[]> {
  const qs = new URLSearchParams();
  if (contestId != null) qs.set("contest_id", String(contestId));

  const url = qs.toString()
    ? `/api/proxy/admin/qna/questions?${qs.toString()}`
    : "/api/proxy/admin/qna/questions";

  return apiFetchClient<QnaQuestionDetail[]>(url, {
    method: "GET",
    cache: "no-store",
  });
}

export async function createAdminAnswer(
  questionId: number,
  payload: CreateAnswerPayload
): Promise<QnaAnswer> {
  return apiFetchClient<QnaAnswer>(`/api/proxy/admin/qna/questions/${questionId}/answer`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminAnswer(
  questionId: number,
  payload: CreateAnswerPayload
): Promise<QnaAnswer> {
  return apiFetchClient<QnaAnswer>(`/api/proxy/admin/qna/questions/${questionId}/answer`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminAnswer(questionId: number): Promise<void> {
  await apiFetchClient<void>(`/api/proxy/admin/qna/questions/${questionId}/answer`, {
    method: "DELETE",
  });
}

export type QnaStatus = "OPEN" | "ANSWERED" | "CLOSED";

export type QnaQuestionListItem = {
  id: number;
  contest_id: number | null;
  title: string;
  is_private: boolean;
  status: QnaStatus;
  author_display_name: string;
  created_at: string;
  updated_at: string;
};

export type QnaAnswer = {
  id: number;
  question_id: number;
  admin_user_id: number;
  content: string;
  created_at: string;
  updated_at: string;
};

export type QnaQuestionDetail = {
  id: number;
  contest_id: number | null;
  user_id: number;
  team_id: number | null;
  title: string;
  content: string;
  is_private: boolean;
  status: QnaStatus;
  author_display_name: string;
  created_at: string;
  updated_at: string;
  answer: QnaAnswer | null;
};

export type CreateQnaPayload = {
  contest_id?: number | null;
  title: string;
  content: string;
  is_private: boolean;
};

export async function getQnaList(
  contestId?: number | null
): Promise<QnaQuestionListItem[]> {
  const qs = new URLSearchParams();
  if (contestId != null) qs.set("contest_id", String(contestId));

  const url = qs.toString() ? `/api/proxy/qna?${qs.toString()}` : `/api/proxy/qna`;

  return apiFetchClient<QnaQuestionListItem[]>(url, {
    method: "GET",
    cache: "no-store",
  });
}

export async function createQna(
  payload: CreateQnaPayload
): Promise<QnaQuestionDetail> {
  return apiFetchClient<QnaQuestionDetail>("/api/proxy/qna", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getQnaDetail(
  questionId: number
): Promise<QnaQuestionDetail> {
  return apiFetchClient<QnaQuestionDetail>(`/api/proxy/qna/${questionId}`, {
    method: "GET",
    cache: "no-store",
  });
}

export async function deleteAdminQuestion(questionId: number): Promise<void> {
  await apiFetchClient<void>(`/api/proxy/admin/qna/questions/${questionId}`, {
    method: "DELETE",
  });
}
