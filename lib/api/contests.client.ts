import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type ContestStatus = "UPCOMING" | "ONGOING" | "ENDED" | "INACTIVE";

type ContestDetailApi = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  rules: string | null;
  start_at: string | null;
  end_at: string | null;
  is_active: boolean;
  status: ContestStatus;
  created_at: string;
};

type ContestItemApi = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  rules: string | null;
  start_at: string | null;
  end_at: string | null;
  is_active: boolean;
  status: ContestStatus;
  created_at: string;
};

export type ContestDetail = {
  id: number;
  slug: string;
  title: string;
  description?: string;
  rules?: string;
  startAt?: string;
  endAt?: string;
  isActive: boolean;
  status: ContestStatus;
  createdAt: string;

  // 기존 UI 호환용으로 남겨도 됨
  bannerText?: string;
};

export type ContestItem = {
  id: number;
  slug: string;
  title: string;
  description?: string;
  rules?: string;
  startAt?: string;
  endAt?: string;
  isActive: boolean;
  status: ContestStatus;
  createdAt: string;

  // 기존 UI 호환용
  shortDescription?: string;
};

function mapContestDetail(api: ContestDetailApi): ContestDetail {
  return {
    id: api.id,
    slug: api.slug,
    title: api.title,
    description: api.description ?? undefined,
    rules: api.rules ?? undefined,
    startAt: api.start_at ?? undefined,
    endAt: api.end_at ?? undefined,
    isActive: api.is_active,
    status: api.status,
    createdAt: api.created_at,
    bannerText: api.title,
  };
}

function mapContestItem(api: ContestItemApi): ContestItem {
  return {
    id: api.id,
    slug: api.slug,
    title: api.title,
    description: api.description ?? undefined,
    rules: api.rules ?? undefined,
    startAt: api.start_at ?? undefined,
    endAt: api.end_at ?? undefined,
    isActive: api.is_active,
    status: api.status,
    createdAt: api.created_at,
    shortDescription: api.description ?? undefined,
  };
}

export async function getContest(id: number): Promise<ContestDetail> {
  const res = await apiFetchClient<ContestDetailApi>(`/api/proxy/contests/${id}`);
  return mapContestDetail(res);
}

export async function listContests(): Promise<ContestItem[]> {
  const res = await apiFetchClient<ContestItemApi[]>("/api/proxy/contests");
  return res.map(mapContestItem);
}