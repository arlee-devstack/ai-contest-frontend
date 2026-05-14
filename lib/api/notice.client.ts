import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type NoticeListItem = {
  id: number;
  contest_id: number | null;
  contest_title?: string | null;
  title: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type AttachmentItem = {
  key: string;
  url: string;
  filename: string;
  content_type: string;
  size: number;
};

export type NoticeDetail = {
  id: number;
  contest_id: number | null;
  contest_title?: string | null;
  title: string;
  content_html: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  attachments_json?: AttachmentItem[];
};

export type NoticeListResponse = {
  items: NoticeListItem[];
  total: number;
  page?: number;
  page_size?: number;
};

export type GetAdminNoticesParams = {
  page?: number;
  page_size?: number;
  search?: string;
  status?: "all" | "published" | "draft";
};

export type NoticeCreatePayload = {
  contest_id: number;
  title: string;
  content_html: string;
  is_published: boolean;
  files?: File[];
};

export type NoticeUpdatePayload = {
  contest_id: number;
  title: string;
  content_html: string;
  is_published: boolean;
  files?: File[];
};

function hasFiles(files?: File[]) {
  return Array.isArray(files) && files.length > 0;
}

function buildNoticeFormData(payload: NoticeCreatePayload | NoticeUpdatePayload) {
  const formData = new FormData();
  formData.append("contest_id", String(payload.contest_id));
  formData.append("title", payload.title);
  formData.append("content_html", payload.content_html);
  formData.append("is_published", String(payload.is_published));
  payload.files?.forEach((file) => formData.append("files", file));
  return formData;
}

export async function getAdminNotices(
  params: GetAdminNoticesParams = {}
): Promise<NoticeListResponse> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    page_size: String(params.page_size ?? 10),
  });

  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }

  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }

  return apiFetchClient<NoticeListResponse>(`/api/proxy/admin/notices?${query.toString()}`, {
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
    body: hasFiles(payload.files)
      ? buildNoticeFormData(payload)
      : JSON.stringify({
          contest_id: payload.contest_id,
          title: payload.title,
          content_html: payload.content_html,
          is_published: payload.is_published,
        }),
  });
}

export async function updateNotice(
  noticeId: string | number,
  payload: NoticeUpdatePayload
): Promise<NoticeDetail> {
  return apiFetchClient<NoticeDetail>(`/api/proxy/admin/notices/${noticeId}`, {
    method: "PATCH",
    body: hasFiles(payload.files)
      ? buildNoticeFormData(payload)
      : JSON.stringify({
          contest_id: payload.contest_id,
          title: payload.title,
          content_html: payload.content_html,
          is_published: payload.is_published,
        }),
  });
}

export async function deleteNotice(noticeId: string | number): Promise<void> {
  await apiFetchClient<void>(`/api/proxy/admin/notices/${noticeId}`, {
    method: "DELETE",
  });
}
