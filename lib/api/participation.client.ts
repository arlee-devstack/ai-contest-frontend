import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type ParticipationMe = {
  contest_id: number;
  user_id: number;
  participating: boolean;
  team_id: number | null;
  member_type: "LEADER" | "MEMBER" | null;
  role: string | null;
};

export async function getMyParticipation(contestId: number): Promise<ParticipationMe | null> {
  try {
    return await apiFetchClient<ParticipationMe>(
      `/api/proxy/contests/${contestId}/me/participation`
    );
  } catch {
    return null;
  }
}