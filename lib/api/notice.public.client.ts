import { apiFetchClient } from "./apiFetch.client";

export type NoticeListItem = {
  id: number;
  title: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type NoticeListResponse = {
  items: NoticeListItem[];
  total: number;
  page: number;
  page_size: number;
};

export type NoticeDetail = {
  id: number;
  title: string;
  content_html: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type FetchPublicNoticesParams = {
  page?: number;
  page_size?: number;
  search?: string;
};

export async function fetchPublicNotices(
  params: FetchPublicNoticesParams = {}
) {
  const query = new URLSearchParams();

  query.set("page", String(params.page ?? 1));
  query.set("page_size", String(params.page_size ?? 10));

  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }

  return apiFetchClient<NoticeListResponse>(
    `/api/proxy/notices?${query.toString()}`
  );
}

export async function fetchPublicNoticeDetail(noticeId: number | string) {
  return apiFetchClient<NoticeDetail>(`/api/proxy/notices/${noticeId}`);
}