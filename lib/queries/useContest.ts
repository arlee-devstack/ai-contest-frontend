"use client";

import { useQuery } from "@tanstack/react-query";
import { getContest } from "@/lib/api/contests.client";
import { listContests } from "@/lib/api/contests.client";

export function useContest(id: number) {
  const enabled = Number.isInteger(id) && id > 0;
  console.log(id, typeof(id))
  return useQuery({
    queryKey: ["contest", id],
    queryFn: () => getContest(id),
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useContests() {
  return useQuery({
    queryKey: ["contests"],
    queryFn: listContests,
    staleTime: 30_000,
    retry: 1,
  });
}