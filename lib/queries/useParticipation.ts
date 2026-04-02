// lib/queries/useParticipation.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyParticipation } from "@/lib/api/participation.client";

export type ParticipationMe = {
  contest_id: number;
  user_id: number;
  participating: boolean;
  team_id: number | null;
  member_type: "LEADER" | "MEMBER" | null;
  role: "PARTICIPANT" | "FINALIST" | string | null;
};

async function fetchParticipation(contestId: number): Promise<ParticipationMe | null> {
  const res = await fetch(`/api/proxy/contests/${contestId}/me/participation`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 401 || res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error("참여 정보 조회 실패");
  }

  return res.json();
}

export function useParticipation(contestId?: number) {
  return useQuery({
    queryKey: ["contest-participation", contestId],
    queryFn: () => fetchParticipation(contestId!),
    enabled: !!contestId,
    staleTime: 30 * 1000,
  });
}

export function useMyParticipation(contestId: number) {
  return useQuery({
    queryKey: ["contest-participation", contestId],
    queryFn: () => getMyParticipation(contestId),
    enabled: Number.isInteger(contestId) && contestId > 0,
    staleTime: 0,
    retry: 0,
  });
}