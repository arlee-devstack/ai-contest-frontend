"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyContests, getMyQna } from "@/lib/api/mypage.client";

export function useMyContests() {
  return useQuery({
    queryKey: ["me", "contests"],
    queryFn: getMyContests,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useMyQna() {
  return useQuery({
    queryKey: ["me", "qna"],
    queryFn: getMyQna,
    staleTime: 30_000,
    retry: 1,
  });
}
