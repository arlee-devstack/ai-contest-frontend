import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type AdminContestRow = {
  id: number;
  title: string;
  host: string;     // 지금 응답에 없으니 "-" 처리
  period: string;   // 지금 응답에 없으니 "created_at" 기반으로 임시 표시
  prize: string;    // 지금 응답에 없으니 "-" 처리
};

type ContestApiRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  created_at: string; // ISO
};

export type ListAdminContestsResponse = {
  items: AdminContestRow[];
  total: number;
};

function formatDate(iso: string) {
  // "2026-02-25T14:10:41" -> "2026-02-25"
  return iso?.slice(0, 10) ?? "-";
}

export async function listAdminContests(params: {
  q?: string;
  page: number;
  pageSize: number;
}): Promise<ListAdminContestsResponse> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q); // 백엔드가 q를 지원 안 하면 무시될 수 있음
  // ⚠️ 백엔드가 page/pageSize를 아직 지원 안 하면 프론트에서 자를 거임
  // sp.set("page", String(params.page));
  // sp.set("pageSize", String(params.pageSize));

  const data = await apiFetchClient<ContestApiRow[]>(`/api/proxy/contests?${sp.toString()}`);

  // --- 프론트에서 검색(q) 필터 (백엔드가 q 미지원일 때도 동작) ---
  const filtered = params.q
    ? data.filter((c) => c.title?.toLowerCase().includes(params.q!.toLowerCase()))
    : data;

  // --- 프론트에서 페이지네이션 (백엔드가 페이징 미지원일 때도 동작) ---
  const total = filtered.length;
  const start = (params.page - 1) * params.pageSize;
  const end = start + params.pageSize;
  const paged = filtered.slice(start, end);

  return {
    total,
    items: paged.map((c) => ({
      id: c.id,
      title: c.title,
      host: "-",                 // 없으니 임시
      period: formatDate(c.created_at), // 임시로 생성일 표시
      prize: "-",                // 없으니 임시
    })),
  };
}