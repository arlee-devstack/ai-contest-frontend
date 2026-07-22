"use client";

export class ApiError extends Error {
  status: number;
  payload: unknown;
  code?: string;
  detail?: string;

  constructor(status: number, payload: unknown) {
    const serverErrorMessage = "서버 오류가 발생했습니다. 관리자에게 문의하세요.";
    const errorPayload =
      typeof payload === "object" && payload !== null
        ? (payload as { detail?: unknown; message?: unknown; code?: unknown })
        : null;
    const detailMessage = Array.isArray(errorPayload?.detail)
      ? errorPayload.detail
          .map((item) =>
            typeof item === "object" && item !== null
              ? JSON.stringify(item)
              : String(item)
          )
          .join("\n")
      : typeof errorPayload?.detail === "string"
        ? errorPayload.detail
        : undefined;
    const message =
      status >= 500
        ? serverErrorMessage
        : detailMessage
        ? detailMessage
        : typeof errorPayload?.message === "string"
          ? errorPayload.message
          : typeof payload === "string" && payload.trim()
            ? payload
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
let isRedirectingToMaintenance = false;

async function handleMaintenanceResponse(res: Response) {
  if (typeof window === "undefined" || res.status !== 503 || isRedirectingToMaintenance) return;
  const payload = await res.clone().json().catch(() => null);
  if (!payload || payload.code !== "SYSTEM_MAINTENANCE" || window.location.pathname === "/maintenance") return;

  isRedirectingToMaintenance = true;
  sessionStorage.setItem(
    "maintenance_return_to",
    window.location.pathname + window.location.search
  );
  window.location.href = "/maintenance";
}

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

  await handleMaintenanceResponse(res);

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
