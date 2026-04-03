import "server-only";
import { cookies, headers as nextHeaders } from "next/headers";

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const API_PREFIX = "/api/v1";

type Ok<T> = { ok: true; data: T; setCookies: string[] };
type Fail = { ok: false; status: number; error: any; setCookies: string[] };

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

  if (init.auth) {
    const cookieStore = await cookies();
    const token = cookieStore.get("access_token")?.value;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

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
    });
  } catch (e) {
    return {
      ok: false,
      status: 0,
      error: { message: "Network error", detail: String(e) },
      setCookies: [],
    };
  }

  // @ts-ignore
  const setCookies: string[] = res.headers.getSetCookie?.() ?? [];
  if (setCookies.length === 0) {
    const sc = res.headers.get("set-cookie");
    if (sc) setCookies.push(sc);
  }

  const ct = res.headers.get("content-type") || "";
  const isJson = ct.includes("application/json");
  const payload = isJson
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: payload ?? { message: res.statusText },
      setCookies,
    };
  }

  return { ok: true, data: payload as T, setCookies };
}