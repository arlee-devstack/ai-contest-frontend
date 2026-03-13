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

export async function apiFetchClient<T>(
  input: string,
  init: RequestInit = {}
): Promise<T> {
  const doFetch = () =>
    fetch(input, {
      ...init,
      headers: {
        ...(init.headers || {}),
        "Content-Type": "application/json",
      },
      credentials: "include",
    });

  let res = await doFetch();

  // 401이면 refresh 1회 시도
  if (res.status === 401) {
    const refreshed = await refreshOnce();
    if (refreshed) {
      res = await doFetch();
    }
  }

  const ct = res.headers.get("content-type") || "";
  const isJson = ct.includes("application/json");
  const payload = isJson
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    throw new ApiError(res.status, payload);
  }

  return payload as T;
}

export async function apiGetClient<T>(path: string) {
  return apiFetchClient<T>(path, { method: "GET" });
}