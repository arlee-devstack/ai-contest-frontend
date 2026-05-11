"use client";

import { apiGetClient, apiFetchClient } from "@/lib/api/apiFetch.client";

export type TeamNameCheckRes = { available: boolean };

export type MemberEmailCheckRes = {
  registered: boolean;
  already_participating: boolean;
  user_id: number | null;
};

export async function checkTeamName(contestId: number, name: string) {
  const qs = new URLSearchParams({ name }).toString();
  return apiGetClient<TeamNameCheckRes>(`/api/proxy/contests/${contestId}/team-name?${qs}`);
}

export async function checkMemberEmail(contestId: number, email: string) {
  const qs = new URLSearchParams({ email }).toString();
  return apiGetClient<MemberEmailCheckRes>(`/api/proxy/contests/${contestId}/member-email?${qs}`);
}

// ✅ multipart submit
export async function submitApplicationForm(contestId: number, fd: FormData) {
  return apiFetchClient(`/api/proxy/contests/${contestId}/applications`, {
    method: "POST",
    body: fd,
  });
}
