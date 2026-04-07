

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
  const res = await fetch(`/api/proxy/qna/${questionId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<QnaQuestionDetail>(res);
}

export async function deleteQna(questionId: number): Promise<void> {
  const res = await fetch(`/api/proxy/qna/${questionId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "삭제에 실패했습니다." }));
    throw new Error(err?.detail || err?.message || "삭제에 실패했습니다.");
  }
}

export async function getAdminQnaList(contestId?: number | null): Promise<QnaQuestionDetail[]> {
  const qs = new URLSearchParams();
  if (contestId != null) qs.set("contest_id", String(contestId));

  const url = qs.toString()
    ? `/api/proxy/admin/qna/questions?${qs.toString()}`
    : "/api/proxy/admin/qna/questions";

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });
  return parseJson<QnaQuestionDetail[]>(res);
}

export async function createAdminAnswer(
  questionId: number,
  payload: CreateAnswerPayload
): Promise<QnaAnswer> {
  const res = await fetch(`/api/proxy/admin/qna/questions/${questionId}/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<QnaAnswer>(res);
}

export async function updateAdminAnswer(
  questionId: number,
  payload: CreateAnswerPayload
): Promise<QnaAnswer> {
  const res = await fetch(`/api/proxy/admin/qna/questions/${questionId}/answer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<QnaAnswer>(res);
}

export async function deleteAdminAnswer(questionId: number): Promise<void> {
  const res = await fetch(`/api/proxy/admin/qna/questions/${questionId}/answer`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "삭제에 실패했습니다." }));
    throw new Error(err?.detail || err?.message || "삭제에 실패했습니다.");
  }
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

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res
      .json()
      .catch(() => ({ message: "요청에 실패했습니다." }));
    throw new Error(err?.detail || err?.message || "요청에 실패했습니다.");
  }
  return res.json();
}

export async function getQnaList(
  contestId?: number | null
): Promise<QnaQuestionListItem[]> {
  const qs = new URLSearchParams();
  if (contestId != null) qs.set("contest_id", String(contestId));

  const url = qs.toString() ? `/api/proxy/qna?${qs.toString()}` : `/api/proxy/qna`;

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<QnaQuestionListItem[]>(res);
}

export async function createQna(
  payload: CreateQnaPayload
): Promise<QnaQuestionDetail> {
  const res = await fetch("/api/proxy/qna", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return parseJson<QnaQuestionDetail>(res);
}

export async function getQnaDetail(
  questionId: number
): Promise<QnaQuestionDetail> {
  const res = await fetch(`/api/proxy/qna/${questionId}`, {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<QnaQuestionDetail>(res);
}

export async function deleteAdminQuestion(questionId: number): Promise<void> {
  const res = await fetch(`/api/proxy/admin/qna/questions/${questionId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "질문 삭제에 실패했습니다." }));
    throw new Error(err?.detail || err?.message || "질문 삭제에 실패했습니다.");
  }
}