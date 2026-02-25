"use client";

import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/api/auth.client";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    retry: false, // me는 401이면 retry 의미 없음
  });
}