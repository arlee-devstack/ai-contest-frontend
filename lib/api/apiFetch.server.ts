import "server-only";
import { cookies, headers as nextHeaders } from "next/headers";

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const API_PREFIX = "/api/v1";

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {}
): Promise<
  { ok: true; data: T } |
  { ok: false; status: number; error: any }
> {
  const url = `${BASE_URL}${API_PREFIX}${path}`;

  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  // 🔥 1️⃣ 브라우저 쿠키를 그대로 FastAPI로 전달
  const incomingCookie = (await nextHeaders()).get("cookie");
  if (incomingCookie) {
    headers.set("cookie", incomingCookie);
  }

  // 🔥 2️⃣ (선택) Authorization도 같이 쓰고 싶으면 유지
  if (init.auth) {
    const cookieStore = await cookies();
    const token = cookieStore.get("access_token")?.value;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let res: Response;

  try {
    res = await fetch(url, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch (e) {
    return {
      ok: false,
      status: 0,
      error: { message: "Network error", detail: String(e) },
    };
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
    };
  }

  return { ok: true, data: payload as T };
}