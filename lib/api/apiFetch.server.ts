import "server-only";
import { headers as nextHeaders } from "next/headers";
import { NextResponse } from "next/server";

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const API_PREFIX = "/api/v1";

type Ok<T> = { ok: true; data: T; setCookies: string[] };
type ErrorPayload = {
  detail?: string;
  message?: string;
  [key: string]: unknown;
};
type Fail = { ok: false; status: number; error: ErrorPayload; setCookies: string[] };
type HeadersWithSetCookie = Headers & {
  getSetCookie?: () => string[];
};

export function getSetCookies(headers: Headers) {
  const setCookies = (headers as HeadersWithSetCookie).getSetCookie?.() ?? [];
  if (setCookies.length === 0) {
    const cookie = headers.get("set-cookie");
    if (cookie) setCookies.push(cookie);
  }
  return setCookies;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {}
): Promise<Ok<T> | Fail> {
  const url = `${BASE_URL}${API_PREFIX}${path}`;

  const headers = new Headers(init.headers);

  const hasBody = init.body !== undefined && init.body !== null;
  const rawBody = init.body as unknown;

  const isFormData =
    typeof FormData !== "undefined" && rawBody instanceof FormData;

  if (!headers.has("Content-Type") && hasBody && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  const incomingCookie = (await nextHeaders()).get("cookie");
  if (incomingCookie) headers.set("cookie", incomingCookie);

  let body: BodyInit | undefined = undefined;

  if (hasBody) {
    if (
      typeof rawBody === "string" ||
      rawBody instanceof FormData ||
      rawBody instanceof URLSearchParams ||
      rawBody instanceof Blob ||
      rawBody instanceof ArrayBuffer
    ) {
      body = rawBody as BodyInit;
    } else {
      body = JSON.stringify(rawBody);
    }
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
      body,
      cache: "no-store",
      credentials: "include",
    });
  } catch (e) {
    return {
      ok: false,
      status: 0,
      error: { message: "Network error", detail: String(e) },
      setCookies: [],
    };
  }

  const setCookies = getSetCookies(res.headers);

  const ct = res.headers.get("content-type") || "";
  const isJson = ct.includes("application/json");
  const payload = isJson
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const error =
      typeof payload === "object" && payload !== null
        ? (payload as ErrorPayload)
        : { message: payload?.toString() || res.statusText };

    return {
      ok: false,
      status: res.status,
      error,
      setCookies,
    };
  }

  return { ok: true, data: payload as T, setCookies };
}

export function withSetCookies(response: NextResponse, setCookies: string[]) {
  setCookies.forEach((cookie) => response.headers.append("set-cookie", cookie));
  return response;
}

export function jsonWithSetCookies(
  body: unknown,
  init: ResponseInit | undefined,
  setCookies: string[]
) {
  return withSetCookies(NextResponse.json(body, init), setCookies);
}
