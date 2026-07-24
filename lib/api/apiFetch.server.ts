import "server-only";
import { headers as nextHeaders } from "next/headers";
import { NextResponse } from "next/server";
import { request } from "undici";

const BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL!;
const API_PREFIX = "/api/v1";

type Ok<T> = {
  ok: true;
  data: T;
  setCookies: string[];
};

type ErrorPayload = {
  detail?: string;
  message?: string;
  [key: string]: unknown;
};

type Fail = {
  ok: false;
  status: number;
  error: ErrorPayload;
  setCookies: string[];
};

type HeadersWithSetCookie = Headers & {
  getSetCookie?: () => string[];
};

export function getSetCookies(headers: Headers) {
  const setCookies =
    (headers as HeadersWithSetCookie).getSetCookie?.() ?? [];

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

  const headers: Record<string, string> = {};

  new Headers(init.headers).forEach((value, key) => {
    headers[key] = value;
  });

  const incomingCookie = (await nextHeaders()).get("cookie");

  if (incomingCookie) {
    headers.cookie = incomingCookie;
  }

  const rawBody = init.body as unknown;
  const hasBody = rawBody !== undefined && rawBody !== null;

  let body: string | Uint8Array | undefined;

  if (hasBody) {
    if (typeof rawBody === "string") {
      body = rawBody;
      headers["content-type"] ??= "application/json";
    } else if (rawBody instanceof FormData) {
      // fetch/Response의 multipart encoder를 이용해 boundary와 body를 생성한다.
      const encoded = new Response(rawBody);

      body = new Uint8Array(await encoded.arrayBuffer());
      headers["content-type"] ??=
        encoded.headers.get("content-type") ?? "multipart/form-data";
    } else if (rawBody instanceof URLSearchParams) {
      body = rawBody.toString();
      headers["content-type"] ??=
        "application/x-www-form-urlencoded;charset=UTF-8";
    } else if (rawBody instanceof Blob) {
      body = new Uint8Array(await rawBody.arrayBuffer());

      if (rawBody.type) {
        headers["content-type"] ??= rawBody.type;
      }
    } else if (rawBody instanceof ArrayBuffer) {
      body = new Uint8Array(rawBody);
    } else if (ArrayBuffer.isView(rawBody)) {
      body = new Uint8Array(
        rawBody.buffer,
        rawBody.byteOffset,
        rawBody.byteLength
      );
    } else {
      body = JSON.stringify(rawBody);
      headers["content-type"] ??= "application/json";
    }
  }

  let response: Awaited<ReturnType<typeof request>>;

  try {
    response = await request(url, {
      method: (init.method ?? "GET") as NonNullable<
        Parameters<typeof request>[1]
      >["method"],
      headers,
      body,
      signal: init.signal,
      maxRedirections: init.redirect === "manual" ? 0 : 5,
    });
  } catch (error) {
    return {
      ok: false,
      status: 0,
      error: {
        message: "Network error",
        detail: error instanceof Error ? error.message : String(error),
      },
      setCookies: [],
    };
  }

  const setCookieHeader = response.headers["set-cookie"];

  const setCookies = setCookieHeader
    ? Array.isArray(setCookieHeader)
      ? setCookieHeader
      : [setCookieHeader]
    : [];

  const contentTypeHeader = response.headers["content-type"];

  const contentType = Array.isArray(contentTypeHeader)
    ? contentTypeHeader.join(";")
    : contentTypeHeader ?? "";

  const isJson = contentType
    .toLowerCase()
    .includes("application/json");

  let payload: unknown;

  try {
    payload = isJson
      ? await response.body.json()
      : await response.body.text();
  } catch {
    payload = null;
  }

  if (response.statusCode < 200 || response.statusCode >= 300) {
    const error: ErrorPayload =
      typeof payload === "object" && payload !== null
        ? (payload as ErrorPayload)
        : {
            message:
              typeof payload === "string" && payload.length > 0
                ? payload
                : `Backend request failed with status ${response.statusCode}`,
          };

    return {
      ok: false,
      status: response.statusCode,
      error,
      setCookies,
    };
  }

  return {
    ok: true,
    data: payload as T,
    setCookies,
  };
}

export function withSetCookies(
  response: NextResponse,
  setCookies: string[]
) {
  setCookies.forEach((cookie) => {
    response.headers.append("set-cookie", cookie);
  });

  return response;
}

export function jsonWithSetCookies(
  body: unknown,
  init: ResponseInit | undefined,
  setCookies: string[]
) {
  return withSetCookies(
    NextResponse.json(body, init),
    setCookies
  );
}