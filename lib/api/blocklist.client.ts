"use client";

import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type BlockMatchType = "exact" | "domain";

export type BlockedParticipant = {
  id: string;
  competition_id: number | null;
  email_normalized: string;
  match_type: BlockMatchType;
  reason: string | null;
  created_by: string;
  created_at: string;
  expires_at: string | null;
  is_active: boolean;
};

export type BlockedAttemptLog = {
  id: string;
  attempted_email: string;
  matched_block_id: string | null;
  competition_id: number | null;
  ip_address: string | null;
  attempted_at: string;
};

type Page<T> = {
  total: number;
  page: number;
  size: number;
  items: T[];
};

type PageLike<T> =
  | T[]
  | {
      total?: number;
      count?: number;
      page?: number;
      size?: number;
      page_size?: number;
      skip?: number;
      limit?: number;
      items?: T[];
      results?: T[];
      data?: T[] | Page<T> | { items?: T[]; total?: number; skip?: number; limit?: number };
    };

function normalizePage<T>(
  payload: PageLike<T>,
  fallback: { page: number; size: number }
): Page<T> {
  if (Array.isArray(payload)) {
    return {
      total: payload.length,
      page: fallback.page,
      size: fallback.size,
      items: payload,
    };
  }

  const nested = payload.data;
  if (Array.isArray(nested)) {
    return {
      total: payload.total ?? payload.count ?? nested.length,
      page: payload.page ?? fallback.page,
      size: payload.size ?? payload.page_size ?? fallback.size,
      items: nested,
    };
  }

  if (nested && typeof nested === "object") {
    return normalizePage(nested as PageLike<T>, fallback);
  }

  const items = payload.items ?? payload.results ?? [];
  const size = payload.size ?? payload.page_size ?? payload.limit ?? fallback.size;
  const page = payload.page ?? (payload.skip != null ? Math.floor(payload.skip / size) + 1 : fallback.page);
  return {
    total: payload.total ?? payload.count ?? items.length,
    page,
    size,
    items,
  };
}

export type CreateBlockPayload = {
  competition_id?: number | null;
  email: string;
  match_type: BlockMatchType;
  reason?: string;
  expires_at?: string | null;
};

export type UpdateBlockPayload = {
  reason?: string | null;
  expires_at?: string | null;
  is_active?: boolean;
};

export function listBlockRules(params: {
  page: number;
  size: number;
  competitionId?: number | null;
  search?: string;
}) {
  const query = new URLSearchParams({
    skip: String((params.page - 1) * params.size),
    limit: String(params.size),
  });
  if (params.competitionId != null) query.set("competition_id", String(params.competitionId));
  if (params.search) query.set("search", params.search);
  return apiFetchClient<PageLike<BlockedParticipant>>("/api/proxy/admin/blocklist?" + query.toString())
    .then((payload) => normalizePage(payload, { page: params.page, size: params.size }));
}

export function createBlockRule(payload: CreateBlockPayload) {
  return apiFetchClient<BlockedParticipant>("/api/proxy/admin/blocklist", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateBlockRule(id: string, payload: UpdateBlockPayload) {
  return apiFetchClient<BlockedParticipant>(`/api/proxy/admin/blocklist/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteBlockRule(id: string) {
  return apiFetchClient<void>(`/api/proxy/admin/blocklist/${id}`, {
    method: "DELETE",
  });
}

export function listBlockAttempts(params: {
  page: number;
  size: number;
  competitionId?: number | null;
  dateFrom?: string;
  dateTo?: string;
}) {
  const query = new URLSearchParams({
    skip: String((params.page - 1) * params.size),
    limit: String(params.size),
  });
  if (params.competitionId != null) query.set("competition_id", String(params.competitionId));
  if (params.dateFrom) query.set("date_from", params.dateFrom);
  if (params.dateTo) query.set("date_to", params.dateTo);
  return apiFetchClient<PageLike<BlockedAttemptLog>>(
    "/api/proxy/admin/blocklist/logs/attempts?" + query.toString()
  ).then((payload) => normalizePage(payload, { page: params.page, size: params.size }));
}
