"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchPublicNotices,
  FetchPublicNoticesParams,
} from "@/lib/api/notice.public.client";

export function usePublicNoticeList(params: FetchPublicNoticesParams) {
  return useQuery({
    queryKey: ["public-notices", params],
    queryFn: () => fetchPublicNotices(params),
    enabled: Number.isInteger(params.contestId) && params.contestId > 0,
  });
}
