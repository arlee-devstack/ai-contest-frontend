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
  // apiFetchClient는 Content-Type을 json으로 강제하니 사용하면 안 됨
  const res = await fetch(`/api/proxy/contests/${contestId}/applications`, {
    method: "POST",
    body: fd,
    credentials: "include",
  });

  const ct = res.headers.get("content-type") || "";
  const payload = ct.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) throw new Error(payload?.detail || payload?.message || `Submit failed (${res.status})`);
  return payload;
}