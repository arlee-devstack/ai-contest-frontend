"use client";

export class ApiError extends Error {
  status: number;
  payload: unknown;
  code?: string;
  detail?: string;

  constructor(status: number, payload: unknown) {
    const errorPayload =
      typeof payload === "object" && payload !== null
        ? (payload as { detail?: unknown; message?: unknown; code?: unknown })
        : null;
    const message =
      typeof errorPayload?.detail === "string"
        ? errorPayload.detail
        : typeof errorPayload?.message === "string"
          ? errorPayload.message
          : `API Error (${status})`;

    super(message);
    this.status = status;
    this.payload = payload;
    this.detail = message;
    this.code =
      typeof errorPayload?.code === "string" ? errorPayload.code : undefined;
  }
}

type ApiFetchClientInit = RequestInit & {
  logoutOnUnauthorized?: boolean;
};

let isRedirectingToLoginRequired = false;

function isAuthStatusRequest(input: RequestInfo | URL) {
  const path =
    typeof input === "string"
      ? input
      : input instanceof Request
        ? input.url
        : input.toString();
  return path.includes("/api/proxy/auth/me") || path.includes("/api/proxy/auth/logout");
}

export function redirectToLoginRequiredByUnauthorized() {
  if (typeof window === "undefined" || isRedirectingToLoginRequired) return;

  const { pathname, search } = window.location;

  isRedirectingToLoginRequired = true;
  const next = encodeURIComponent(`${pathname}${search}`);
  window.location.href = `/api/auth/login?next=${next}`;
}

export const logoutByUnauthorized = redirectToLoginRequiredByUnauthorized;

export function handleUnauthorizedResponse(
  res: Response,
  options?: { logoutOnUnauthorized?: boolean }
) {
  const shouldLogout = options?.logoutOnUnauthorized ?? true;
  if (res.status === 401 && shouldLogout) {
    redirectToLoginRequiredByUnauthorized();
  }
}

export async function apiFetchRawClient(
  input: RequestInfo | URL,
  init: ApiFetchClientInit = {}
): Promise<Response> {
  const {
    logoutOnUnauthorized = !isAuthStatusRequest(input),
    headers,
    ...fetchInit
  } = init;
  const requestHeaders = new Headers(headers);
  const body = fetchInit.body;

  if (
    body != null &&
    !(body instanceof FormData) &&
    !requestHeaders.has("Content-Type")
  ) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const res = await fetch(input, {
    ...fetchInit,
    headers: requestHeaders,
    credentials: "include",
  });

  if (!res.ok) {
    handleUnauthorizedResponse(res, { logoutOnUnauthorized });
  }

  return res;
}

export async function apiFetchClient<T>(
  input: RequestInfo | URL,
  init: ApiFetchClientInit = {}
): Promise<T> {
  const res = await apiFetchRawClient(input, init);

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

export async function apiGetClient<T>(
  path: RequestInfo | URL,
  init: ApiFetchClientInit = {}
) {
  return apiFetchClient<T>(path, { ...init, method: "GET" });
}
