// lib/queries/useParticipation.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api/apiFetch.client";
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
  try {
    return await apiFetchClient<ParticipationMe>(
      `/api/proxy/contests/${contestId}/me/participation`,
      {
        method: "GET",
        cache: "no-store",
        logoutOnUnauthorized: false,
      }
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      ((error as { status?: number }).status === 401 ||
        (error as { status?: number }).status === 404)
    ) {
      return null;
    }
    throw error;
  }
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
