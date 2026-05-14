

import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type UpdateQnaPayload = {
  title?: string;
  content?: string;
  is_private?: boolean;
  files?: File[];
};

export type CreateAnswerPayload = {
  content: string;
};


export type AttachmentItem = {
  key: string;
  url: string;
  filename: string;
  content_type: string;
  size: number;
};

function hasFiles(files?: File[]) {
  return Array.isArray(files) && files.length > 0;
}

function buildQnaFormData(payload: CreateQnaPayload | UpdateQnaPayload) {
  const formData = new FormData();

  if ("contest_id" in payload) {
    formData.append("contest_id", String(payload.contest_id));
  }
  if (payload.title != null) formData.append("title", payload.title);
  if (payload.content != null) formData.append("content", payload.content);
  if (payload.is_private != null) {
    formData.append("is_private", String(payload.is_private));
  }
  payload.files?.forEach((file) => formData.append("files", file));

  return formData;
}

export async function updateQna(
  questionId: number,
  payload: UpdateQnaPayload
): Promise<QnaQuestionDetail> {
  return apiFetchClient<QnaQuestionDetail>(`/api/proxy/qna/${questionId}`, {
    method: "PATCH",
    body: hasFiles(payload.files)
      ? buildQnaFormData(payload)
      : JSON.stringify({
          title: payload.title,
          content: payload.content,
          is_private: payload.is_private,
        }),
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
  contest_title?: string | null;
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
  contest_title?: string | null;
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
  attachments_json?: AttachmentItem[];
};

export type CreateQnaPayload = {
  contest_id: number;
  title: string;
  content: string;
  is_private: boolean;
  files?: File[];
};

export async function getQnaList(
  contestId: number
): Promise<QnaQuestionListItem[]> {
  const qs = new URLSearchParams();
  qs.set("contest_id", String(contestId));

  const url = `/api/proxy/qna?${qs.toString()}`;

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
    body: hasFiles(payload.files)
      ? buildQnaFormData(payload)
      : JSON.stringify({
          contest_id: payload.contest_id,
          title: payload.title,
          content: payload.content,
          is_private: payload.is_private,
        }),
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
