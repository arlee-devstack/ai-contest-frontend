"use client";

import { useQuery } from "@tanstack/react-query";
import { getAdminNotices } from "@/lib/api/notice.client";

export function useNoticeList() {
  return useQuery({
    queryKey: ["admin-notices"],
    queryFn: getAdminNotices,
  });
}