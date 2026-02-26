import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type ContestDetail = {
  id: number;
  title: string;
  description?: string;
  bannerText?: string;
  // D-day 계산용 (없으면 임시로 하드코딩/추후 추가)
  startAt?: string; // ISO
  endAt?: string;   // ISO
};

export function getContest(id: number) {
  return apiFetchClient<ContestDetail>(`/api/proxy/contests/${id}`);
}

export type ContestItem = {
  id: number;
  title: string;
  status?: "UPCOMING" | "ONGOING" | "ENDED";
  startAt?: string; // ISO
  endAt?: string;   // ISO
  shortDescription?: string;
};

export function listContests() {
  return apiFetchClient<ContestItem[]>("/api/proxy/contests");
}