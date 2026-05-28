import { apiGetClient } from "@/lib/api/apiFetch.client";
import type { ContestStatus } from "@/lib/api/contests.client";
import type { QnaStatus } from "@/lib/api/qna.client";

type ListResponse<T> = T[] | { items?: T[] };

export type MyContestItem = {
  contest_id: number;
  title: string;
  status: ContestStatus | null;
  start_at: string | null;
  end_at: string | null;
  team_id: number | null;
  member_type: "LEADER" | "MEMBER" | null;
  role: "PARTICIPANT" | "FINALIST" | string | null;
};

export type MyQnaItem = {
  id: number;
  contest_id: number | null;
  contest_title: string | null;
  title: string;
  status: QnaStatus;
  is_private: boolean;
  created_at: string;
  updated_at: string;
};

function unwrapItems<T>(response: ListResponse<T>): T[] {
  return Array.isArray(response) ? response : response.items ?? [];
}

export async function getMyContests() {
  const response = await apiGetClient<ListResponse<MyContestItem>>(
    "/api/proxy/me/contests",
    { method: "GET", cache: "no-store" }
  );
  return unwrapItems(response);
}

export async function getMyQna() {
  const response = await apiGetClient<ListResponse<MyQnaItem>>(
    "/api/proxy/me/qna",
    { method: "GET", cache: "no-store" }
  );
  return unwrapItems(response);
}
