"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type UrlPaginationOptions = {
  defaultPageSize?: number;
  pageParam?: string;
  pageSizeParam?: string;
};

function positiveInteger(value: string | null, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function useUrlPagination({
  defaultPageSize = 10,
  pageParam = "page",
  pageSizeParam = "pageSize",
}: UrlPaginationOptions = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = positiveInteger(searchParams.get(pageParam), 1);
  const pageSize = positiveInteger(
    searchParams.get(pageSizeParam),
    defaultPageSize
  );

  const setPagination = useCallback(
    (nextPage: number, nextPageSize = pageSize) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(pageParam, String(Math.max(1, nextPage)));
      params.set(pageSizeParam, String(Math.max(1, nextPageSize)));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pageParam, pageSize, pageSizeParam, pathname, router, searchParams]
  );

  const resetPage = useCallback(() => {
    if (page !== 1) setPagination(1, pageSize);
  }, [page, pageSize, setPagination]);

  return { page, pageSize, setPagination, resetPage };
}
