export type NoticeListItem = {
  id: number;
  title: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type NoticeDetail = {
  id: number;
  title: string;
  content_html: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type NoticeListResponse = {
  items: NoticeListItem[];
  total: number;
};

export type NoticeCreatePayload = {
  title: string;
  content_html: string;
  is_published: boolean;
};

export type NoticeUpdatePayload = {
  title: string;
  content_html: string;
  is_published: boolean;
};

export async function getAdminNotices(): Promise<NoticeListResponse> {
  const res = await fetch("/api/proxy/admin/notices", {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("공지사항 목록 조회에 실패했습니다.");
  }

  return res.json();
}

export async function getAdminNotice(noticeId: string | number): Promise<NoticeDetail> {
  const res = await fetch(`/api/proxy/admin/notices/${noticeId}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("공지사항 상세 조회에 실패했습니다.");
  }

  return res.json();
}

export async function createNotice(
  payload: NoticeCreatePayload
): Promise<NoticeDetail> {
  const res = await fetch("/api/proxy/admin/notices", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error("공지사항 생성에 실패했습니다.");
  }

  return res.json();
}

export async function updateNotice(
  noticeId: string | number,
  payload: NoticeUpdatePayload
): Promise<NoticeDetail> {
  const res = await fetch(`/api/proxy/admin/notices/${noticeId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error("공지사항 수정에 실패했습니다.");
  }

  return res.json();
}

export async function deleteNotice(noticeId: string | number): Promise<void> {
  const res = await fetch(`/api/proxy/admin/notices/${noticeId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    throw new Error("공지사항 삭제에 실패했습니다.");
  }
}