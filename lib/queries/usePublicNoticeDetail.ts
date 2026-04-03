"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchPublicNoticeDetail } from "@/lib/api/notice.public.client";

export function usePublicNoticeDetail(noticeId: number | string) {
  return useQuery({
    queryKey: ["public-notice", noticeId],
    queryFn: () => fetchPublicNoticeDetail(noticeId),
    enabled: !!noticeId,
  });
}