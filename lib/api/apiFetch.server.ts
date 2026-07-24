import "server-only";

import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { headers as nextHeaders } from "next/headers";
import { NextResponse } from "next/server";
import { request } from "undici";

const RAW_BASE_URL =
  process.env.BACKEND_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL;

if (!RAW_BASE_URL) {
  throw new Error(
    "BACKEND_BASE_URL or NEXT_PUBLIC_BACKEND_BASE_URL must be configured"
  );
}

const BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");
const API_PREFIX = "/api/v1";
const API_FETCH_DEBUG = process.env.API_FETCH_DEBUG === "true";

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

type ApiFetchInit = RequestInit & {
  auth?: boolean;
};

type EncodedBody = {
  body: string | Uint8Array | Readable | undefined;
  kind: string;
};

export function getSetCookies(headers: Headers): string[] {
  const setCookies =
    (headers as HeadersWithSetCookie).getSetCookie?.() ?? [];

  if (setCookies.length === 0) {
    const cookie = headers.get("set-cookie");

    if (cookie) {
      setCookies.push(cookie);
    }
  }

  return setCookies;
}

function isFormData(value: unknown): value is FormData {
  return (
    typeof FormData !== "undefined" &&
    (value instanceof FormData ||
      Object.prototype.toString.call(value) === "[object FormData]")
  );
}

function isBlob(value: unknown): value is Blob {
  return (
    typeof Blob !== "undefined" &&
    (value instanceof Blob ||
      Object.prototype.toString.call(value) === "[object Blob]" ||
      Object.prototype.toString.call(value) === "[object File]")
  );
}

function isWebReadableStream(
  value: unknown
): value is ReadableStream<Uint8Array> {
  return (
    typeof ReadableStream !== "undefined" &&
    (value instanceof ReadableStream ||
      Object.prototype.toString.call(value) ===
      "[object ReadableStream]")
  );
}

function getCookieNames(cookieHeader: string | null): string[] {
  if (!cookieHeader) {
    return [];
  }

  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const separatorIndex = part.indexOf("=");

      return separatorIndex >= 0
        ? part.slice(0, separatorIndex)
        : part;
    });
}

async function encodeRequestBody(
  rawBody: unknown,
  headers: Headers
): Promise<EncodedBody> {
  if (rawBody === undefined || rawBody === null) {
    return {
      body: undefined,
      kind: "empty",
    };
  }

  /*
   * raw stream은 브라우저가 보낸 body를 그대로 전달하므로
   * 전달받은 Content-Length를 유지한다.
   *
   * 재직렬화되는 body만 기존 Content-Length를 제거한다.
   */
  const isStreamingBody =
    rawBody instanceof Readable ||
    isWebReadableStream(rawBody);

  if (!isStreamingBody) {
    headers.delete("content-length");
  }

  if (rawBody instanceof Readable) {
    return {
      body: rawBody,
      kind: "node-readable",
    };
  }

  if (isWebReadableStream(rawBody)) {
    return {
      body: Readable.fromWeb(
        rawBody as unknown as NodeReadableStream
      ),
      kind: "web-readable-stream",
    };
  }

  if (typeof rawBody === "string") {
    headers.set(
      "content-type",
      headers.get("content-type") ?? "application/json"
    );

    return {
      body: rawBody,
      kind: "string",
    };
  }

  if (isFormData(rawBody)) {
    const encodedResponse = new Response(rawBody);
    const encodedContentType =
      encodedResponse.headers.get("content-type");

    if (
      !encodedContentType ||
      !encodedContentType
        .toLowerCase()
        .includes("multipart/form-data") ||
      !encodedContentType.toLowerCase().includes("boundary=")
    ) {
      throw new Error(
        "Failed to generate multipart/form-data boundary"
      );
    }

    const encodedBody = new Uint8Array(
      await encodedResponse.arrayBuffer()
    );

    headers.set("content-type", encodedContentType);
    headers.set(
      "content-length",
      String(encodedBody.byteLength)
    );

    return {
      body: encodedBody,
      kind: "form-data",
    };
  }

  if (rawBody instanceof URLSearchParams) {
    const encodedBody = rawBody.toString();

    headers.set(
      "content-type",
      headers.get("content-type") ??
      "application/x-www-form-urlencoded;charset=UTF-8"
    );

    headers.set(
      "content-length",
      String(Buffer.byteLength(encodedBody))
    );

    return {
      body: encodedBody,
      kind: "url-search-params",
    };
  }

  if (isBlob(rawBody)) {
    const encodedBody = new Uint8Array(
      await rawBody.arrayBuffer()
    );

    if (rawBody.type) {
      headers.set(
        "content-type",
        headers.get("content-type") ?? rawBody.type
      );
    }

    headers.set(
      "content-length",
      String(encodedBody.byteLength)
    );

    return {
      body: encodedBody,
      kind: "blob",
    };
  }

  if (rawBody instanceof ArrayBuffer) {
    const encodedBody = new Uint8Array(rawBody);

    headers.set(
      "content-length",
      String(encodedBody.byteLength)
    );

    return {
      body: encodedBody,
      kind: "array-buffer",
    };
  }

  if (ArrayBuffer.isView(rawBody)) {
    const encodedBody = new Uint8Array(
      rawBody.buffer,
      rawBody.byteOffset,
      rawBody.byteLength
    );

    headers.set(
      "content-length",
      String(encodedBody.byteLength)
    );

    return {
      body: encodedBody,
      kind: "array-buffer-view",
    };
  }

  const jsonBody = JSON.stringify(rawBody);

  if (jsonBody === undefined) {
    throw new Error(
      `Unsupported request body type: ${Object.prototype.toString.call(
        rawBody
      )}`
    );
  }

  headers.set(
    "content-type",
    headers.get("content-type") ?? "application/json"
  );

  headers.set(
    "content-length",
    String(Buffer.byteLength(jsonBody))
  );

  return {
    body: jsonBody,
    kind: "json",
  };
}
function convertHeadersToRecord(
  source: Headers
): Record<string, string> {
  const result: Record<string, string> = {};

  source.forEach((value, key) => {
    result[key] = value;
  });

  return result;
}

export async function apiFetch<T>(
  path: string,
  init: ApiFetchInit = {}
): Promise<Ok<T> | Fail> {
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const url = `${BASE_URL}${API_PREFIX}${normalizedPath}`;
  const method = (init.method ?? "GET").toUpperCase();

  /*
   * init.headers로 명시적으로 전달된 헤더를 먼저 사용한다.
   * Route Handler의 req.headers.get("cookie") 값이 있다면
   * nextHeaders()가 덮어쓰지 못하게 한다.
   */
  const outgoingHeaders = new Headers(init.headers);

  /*
   * 다른 HTTP 연결 구간에서 재사용하면 안 되는 hop-by-hop 헤더들.
   */
  outgoingHeaders.delete("host");
  outgoingHeaders.delete("connection");
  outgoingHeaders.delete("transfer-encoding");
  outgoingHeaders.delete("upgrade");

  let selectedCookie =
    outgoingHeaders.get("cookie")?.trim() || null;

  if (!selectedCookie) {
    try {
      const incomingHeaders = await nextHeaders();
      selectedCookie =
        incomingHeaders.get("cookie")?.trim() || null;

      if (selectedCookie) {
        outgoingHeaders.set("cookie", selectedCookie);
      }
    } catch (error) {
      /*
       * 요청 컨텍스트 밖에서 호출된 경우 headers()가 실패할 수 있다.
       * init.headers에 Cookie가 없으면 인증되지 않은 요청으로 진행한다.
       */
      if (API_FETCH_DEBUG) {
        console.warn("[apiFetch] Unable to read request headers", {
          path: normalizedPath,
          error:
            error instanceof Error
              ? error.message
              : String(error),
        });
      }
    }
  }

  let encodedBody: EncodedBody;

  try {
    encodedBody = await encodeRequestBody(
      init.body as unknown,
      outgoingHeaders
    );
  } catch (error) {
    return {
      ok: false,
      status: 0,
      error: {
        message: "Request body encoding error",
        detail:
          error instanceof Error
            ? error.message
            : String(error),
      },
      setCookies: [],
    };
  }

  const requestHeaders =
    convertHeadersToRecord(outgoingHeaders);

  if (API_FETCH_DEBUG) {
    const cookieNames = getCookieNames(selectedCookie);

    console.info("[apiFetch:request]", {
      method,
      url,
      bodyKind: encodedBody.kind,
      bodyByteLength:
        encodedBody.body instanceof Uint8Array
          ? encodedBody.body.byteLength
          : typeof encodedBody.body === "string"
            ? Buffer.byteLength(encodedBody.body)
            : null,
      contentType:
        outgoingHeaders.get("content-type") ?? null,
      hasCookie: Boolean(selectedCookie),
      cookieNames,
      hasAccessToken: cookieNames.includes("access_token"),
      hasIdToken: cookieNames.includes("id_token"),
      hasRefreshToken:
        cookieNames.includes("refresh_token"),
      headerNames: [...outgoingHeaders.keys()].sort(),

      /*
       * BFF→backend 요청에서는 redirect를 따라가면 안 된다.
       * HTTP→HTTPS redirect 과정에서 인증 Cookie 및 POST body가
       * 제거될 수 있으므로 항상 0으로 둔다.
       */
      maxRedirections: 0,
    });
  }

  let response: Awaited<ReturnType<typeof request>>;

  try {
    response = await request(url, {
      method: method as NonNullable<
        Parameters<typeof request>[1]
      >["method"],
      headers: requestHeaders,
      body: encodedBody.body,
      signal: init.signal,

    });
  } catch (error) {
    return {
      ok: false,
      status: 0,
      error: {
        message: "Network error",
        detail:
          error instanceof Error
            ? error.message
            : String(error),
      },
      setCookies: [],
    };
  }

  const locationHeader = response.headers.location;
  const location = Array.isArray(locationHeader)
    ? locationHeader[0] ?? null
    : locationHeader ?? null;

  if (
    response.statusCode >= 300 &&
    response.statusCode < 400
  ) {
    console.error("[apiFetch] Unexpected backend redirect", {
      method,
      url,
      statusCode: response.statusCode,
      location,
    });
  }

  const setCookieHeader = response.headers["set-cookie"];

  const setCookies = setCookieHeader
    ? Array.isArray(setCookieHeader)
      ? setCookieHeader
      : [setCookieHeader]
    : [];

  const contentTypeHeader = response.headers["content-type"];

  const responseContentType = Array.isArray(contentTypeHeader)
    ? contentTypeHeader.join(";")
    : contentTypeHeader ?? "";

  const isJson = responseContentType
    .toLowerCase()
    .includes("application/json");

  let payload: unknown = null;

  try {
    if (
      method === "HEAD" ||
      response.statusCode === 204 ||
      response.statusCode === 205
    ) {
      await response.body.dump();
      payload = null;
    } else {
      payload = isJson
        ? await response.body.json()
        : await response.body.text();
    }
  } catch (error) {
    if (API_FETCH_DEBUG) {
      console.warn("[apiFetch] Response parsing failed", {
        method,
        url,
        statusCode: response.statusCode,
        contentType: responseContentType,
        error:
          error instanceof Error
            ? error.message
            : String(error),
      });
    }

    payload = null;
  }

  if (API_FETCH_DEBUG) {
    console.info("[apiFetch:response]", {
      method,
      url,
      statusCode: response.statusCode,
      contentType: responseContentType,
      location,
      setCookieCount: setCookies.length,
    });
  }

  if (
    response.statusCode < 200 ||
    response.statusCode >= 300
  ) {
    const error: ErrorPayload =
      typeof payload === "object" && payload !== null
        ? (payload as ErrorPayload)
        : {
          message:
            typeof payload === "string" &&
              payload.length > 0
              ? payload
              : `Backend request failed with status ${response.statusCode}`,
        };

    /*
     * redirect인 경우 원인을 로그뿐 아니라 호출자에게도 명확하게 전달한다.
     */
    if (
      response.statusCode >= 300 &&
      response.statusCode < 400
    ) {
      error.message = "Unexpected backend redirect";
      error.detail = location
        ? `Backend redirected the request to ${location}`
        : `Backend returned HTTP ${response.statusCode}`;
    }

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
): NextResponse {
  setCookies.forEach((cookie) => {
    response.headers.append("set-cookie", cookie);
  });

  return response;
}

export function jsonWithSetCookies(
  body: unknown,
  init: ResponseInit | undefined,
  setCookies: string[]
): NextResponse {
  return withSetCookies(
    NextResponse.json(body, init),
    setCookies
  );
}