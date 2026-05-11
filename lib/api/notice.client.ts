import { apiFetchClient } from "@/lib/api/apiFetch.client";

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
  return apiFetchClient<NoticeListResponse>("/api/proxy/admin/notices", {
    method: "GET",
    cache: "no-store",
  });
}

export async function getAdminNotice(noticeId: string | number): Promise<NoticeDetail> {
  return apiFetchClient<NoticeDetail>(`/api/proxy/admin/notices/${noticeId}`, {
    method: "GET",
    cache: "no-store",
  });
}

export async function createNotice(
  payload: NoticeCreatePayload
): Promise<NoticeDetail> {
  return apiFetchClient<NoticeDetail>("/api/proxy/admin/notices", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateNotice(
  noticeId: string | number,
  payload: NoticeUpdatePayload
): Promise<NoticeDetail> {
  return apiFetchClient<NoticeDetail>(`/api/proxy/admin/notices/${noticeId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteNotice(noticeId: string | number): Promise<void> {
  await apiFetchClient<void>(`/api/proxy/admin/notices/${noticeId}`, {
    method: "DELETE",
  });
}
