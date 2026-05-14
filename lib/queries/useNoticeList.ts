"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAdminNotices,
  type GetAdminNoticesParams,
} from "@/lib/api/notice.client";

export function useNoticeList(params: GetAdminNoticesParams = {}) {
  return useQuery({
    queryKey: ["admin-notices", params],
    queryFn: () => getAdminNotices(params),
  });
}
