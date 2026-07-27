import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_REDIRECTS = 3;
const MAX_HTML_BYTES = 1024 * 1024;
const FETCH_TIMEOUT_MS = 5000;

type LinkPreview = {
  url: string;
  title: string;
  description: string;
  image_url: string | null;
  site_name: string;
};

function isPrivateIp(address: string) {
  const normalized = address.toLowerCase().replace(/^::ffff:/, "");

  if (isIP(normalized) === 4) {
    const [a, b] = normalized.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }

  if (isIP(address) === 6) {
    return (
      address === "::" ||
      address === "::1" ||
      address.startsWith("fc") ||
      address.startsWith("fd") ||
      /^fe[89ab]/.test(address)
    );
  }

  return true;
}

async function assertPublicUrl(url: URL) {
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("HTTP 또는 HTTPS 링크만 사용할 수 있습니다.");
  }

  const hostname = url.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    throw new Error("내부 주소는 사용할 수 없습니다.");
  }

  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (addresses.length === 0 || addresses.some(({ address }) => isPrivateIp(address))) {
    throw new Error("내부 주소는 사용할 수 없습니다.");
  }
}

function decodeHtml(value: string) {
  const named: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    quot: '"',
    nbsp: " ",
  };

  return value
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10))
    )
    .replace(/&#x([\da-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16))
    )
    .replace(/&([a-z]+);/gi, (entity, name: string) => named[name] ?? entity)
    .replace(/\s+/g, " ")
    .trim();
}

function getAttributes(tag: string) {
  const attributes = new Map<string, string>();
  const pattern = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(tag)) !== null) {
    attributes.set(match[1].toLowerCase(), match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attributes;
}

function getMeta(html: string, keys: string[]) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attributes = getAttributes(tag);
    const key = (attributes.get("property") ?? attributes.get("name") ?? "").toLowerCase();
    if (keys.includes(key)) return decodeHtml(attributes.get("content") ?? "");
  }
  return "";
}

async function readLimitedHtml(response: Response) {
  if (!response.body) return "";

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_HTML_BYTES) {
      await reader.cancel();
      throw new Error("페이지 크기가 너무 큽니다.");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function fetchHtml(initialUrl: URL) {
  let currentUrl = initialUrl;

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    await assertPublicUrl(currentUrl);

    const response = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "Mozilla/5.0 (compatible; AIContestLinkPreview/1.0)",
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || redirectCount === MAX_REDIRECTS) {
        throw new Error("리다이렉트가 너무 많습니다.");
      }
      currentUrl = new URL(location, currentUrl);
      continue;
    }

    if (!response.ok) throw new Error("링크 정보를 불러오지 못했습니다.");

    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new Error("HTML 페이지 링크만 미리 볼 수 있습니다.");
    }

    return { html: await readLimitedHtml(response), finalUrl: currentUrl };
  }

  throw new Error("링크 정보를 불러오지 못했습니다.");
}

function buildPreview(html: string, url: URL): LinkPreview {
  const titleTag = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const title =
    getMeta(html, ["og:title", "twitter:title"]) ||
    decodeHtml(titleTag.replace(/<[^>]*>/g, " ")) ||
    url.hostname;
  const description = getMeta(html, [
    "og:description",
    "twitter:description",
    "description",
  ]);
  const rawImage = getMeta(html, ["og:image", "twitter:image", "twitter:image:src"]);
  let imageUrl: string | null = null;

  if (rawImage) {
    try {
      const resolved = new URL(rawImage, url);
      if (["http:", "https:"].includes(resolved.protocol)) imageUrl = resolved.href;
    } catch {
      imageUrl = null;
    }
  }

  return {
    url: url.href,
    title: title.slice(0, 240),
    description: description.slice(0, 500),
    image_url: imageUrl,
    site_name: (getMeta(html, ["og:site_name"]) || url.hostname).slice(0, 120),
  };
}

async function withSafeImage(preview: LinkPreview): Promise<LinkPreview> {
  if (!preview.image_url) return preview;

  try {
    await assertPublicUrl(new URL(preview.image_url));
    return preview;
  } catch {
    return { ...preview, image_url: null };
  }
}

async function getYoutubePreview(url: URL): Promise<LinkPreview | null> {
  const hostname = url.hostname.toLowerCase();
  const isYoutube =
    hostname === "youtu.be" ||
    hostname === "youtube.com" ||
    hostname.endsWith(".youtube.com");
  if (!isYoutube) return null;

  const endpoint = new URL("https://www.youtube.com/oembed");
  endpoint.searchParams.set("url", url.href);
  endpoint.searchParams.set("format", "json");

  const response = await fetch(endpoint, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) return null;

  const data = (await response.json()) as {
    title?: unknown;
    author_name?: unknown;
    thumbnail_url?: unknown;
  };
  const title = typeof data.title === "string" ? data.title : url.hostname;
  const author = typeof data.author_name === "string" ? data.author_name : "YouTube";
  const thumbnail =
    typeof data.thumbnail_url === "string" ? data.thumbnail_url : null;

  return {
    url: url.href,
    title: title.slice(0, 240),
    description: author,
    image_url: thumbnail,
    site_name: "YouTube",
  };
}

function fallbackPreview(url: URL): LinkPreview {
  return {
    url: url.href,
    title: url.hostname,
    description: "",
    image_url: null,
    site_name: url.hostname,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url !== "string" || !body.url.trim()) {
      return NextResponse.json({ message: "URL을 입력해 주세요." }, { status: 400 });
    }

    const initialUrl = new URL(body.url.trim());
    await assertPublicUrl(initialUrl);

    const youtubePreview = await getYoutubePreview(initialUrl);
    if (youtubePreview) {
      return NextResponse.json(await withSafeImage(youtubePreview));
    }

    try {
      const { html, finalUrl } = await fetchHtml(initialUrl);
      return NextResponse.json(await withSafeImage(buildPreview(html, finalUrl)));
    } catch {
      return NextResponse.json(fallbackPreview(initialUrl));
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "링크 정보를 불러오지 못했습니다.";
    const isInvalidUrl =
      error instanceof TypeError || message.includes("HTTP") || message.includes("내부 주소");
    return NextResponse.json({ message }, { status: isInvalidUrl ? 400 : 422 });
  }
}
