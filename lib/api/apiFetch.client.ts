"use client";

export class ApiError extends Error {
  status: number;
  payload: any;
  constructor(status: number, payload: any) {
    super(payload?.message || `API Error (${status})`);
    this.status = status;
    this.payload = payload;
  }
}

export async function apiFetchClient<T>(input: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: { ...(init.headers || {}), "Content-Type": "application/json" },
    credentials: "include",
  });

  const ct = res.headers.get("content-type") || "";
  const isJson = ct.includes("application/json");
  const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null);

  if (res.status === 401) {
    /**
     * TODO (logout implementation):
     * 401 발생 시 현재는 단순히 에러로 처리하고 있음.
     *
     * 향후 로그아웃 기능 구현 이후에는:
     * 1. /api/auth/logout 호출하여 서버 세션 및 쿠키 정리
     * 2. Keycloak 세션 종료 처리 (필요 시)
     * 3. 로그인 페이지로 리다이렉트
     *
     * 예시:
     * await fetch("/api/auth/logout", { method: "POST" });
     * window.location.href = "/login";
     */
  }

  if (!res.ok) {
    throw new ApiError(res.status, payload);
  }

  return payload as T;
}

export async function apiGetClient<T>(path: string, init: RequestInit = {}) {
  return apiFetchClient<T>(path, { ...init, method: "GET" });
}