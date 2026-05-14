import { NextRequest, NextResponse } from "next/server";
import { apiFetch, withSetCookies } from "@/lib/api/apiFetch.server";

type ContestRow = {
  id: number;
  title: string;
};

type NoticeRow = {
  id: number;
  contest_id: number;
  contest_title?: string | null;
  title: string;
  content_html?: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type NoticeListResponse = {
  items: NoticeRow[];
  total: number;
  page?: number;
  page_size?: number;
};

const SERVER_ERROR_MESSAGE = "서버 오류가 발생했습니다. 관리자에게 문의하세요.";
const BACKEND_MAX_PAGE_SIZE = 100;

function publicErrorPayload(status: number, fallbackMessage: string, error?: unknown) {
  if (status >= 500 || status === 0) {
    return { message: SERVER_ERROR_MESSAGE };
  }

  return error ?? { message: fallbackMessage };
}

function summarizeFormData(formData: FormData) {
  const files = formData.getAll("files").map((value) => {
    if (value instanceof File) {
      return {
        name: value.name,
        type: value.type,
        size: value.size,
      };
    }
    return { value: String(value) };
  });

  return {
    contest_id: formData.get("contest_id"),
    title: formData.get("title"),
    content_html_length: String(formData.get("content_html") ?? "").length,
    is_published: formData.get("is_published"),
    files,
  };
}

function logNoticeProxyError(context: {
  action: string;
  status: number;
  error: unknown;
  requestSummary: unknown;
}) {
  console.error("[notice-proxy]", context.action, {
    status: context.status,
    error: context.error,
    request: context.requestSummary,
  });
}

function parsePositiveInteger(value: string | null, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

async function fetchContestNotices(contest: ContestRow, search: string) {
  const items: NoticeRow[] = [];
  const setCookies: string[] = [];
  let currentPage = 1;
  let total = 0;

  while (currentPage === 1 || items.length < total) {
    const query = new URLSearchParams({
      contest_id: String(contest.id),
      page: String(currentPage),
      page_size: String(BACKEND_MAX_PAGE_SIZE),
    });

    if (search) {
      query.set("search", search);
    }

    const result = await apiFetch<NoticeListResponse>(`/notices?${query.toString()}`, {
      method: "GET",
      auth: true,
    });

    setCookies.push(...result.setCookies);

    if (!result.ok) {
      return { contest, result, items, setCookies };
    }

    items.push(...result.data.items);
    total = result.data.total;

    if (result.data.items.length < BACKEND_MAX_PAGE_SIZE) {
      break;
    }

    currentPage += 1;
  }

  return { contest, result: null, items, setCookies };
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const page = parsePositiveInteger(searchParams.get("page"), 1);
  const pageSize = parsePositiveInteger(searchParams.get("page_size"), 10);
  const search = searchParams.get("search")?.trim().toLowerCase() ?? "";
  const status = searchParams.get("status");

  const contestsResult = await apiFetch<ContestRow[]>("/contests", {
    method: "GET",
    auth: true,
  });

  if (!contestsResult.ok) {
    return withSetCookies(
      NextResponse.json(
        contestsResult.error ?? { message: "경진대회 목록 조회에 실패했습니다." },
        { status: contestsResult.status || 500 }
      ),
      contestsResult.setCookies
    );
  }

  const noticeResults = await Promise.all(
    contestsResult.data.map((contest) => fetchContestNotices(contest, search))
  );

  const failed = noticeResults.find(({ result }) => result && !result.ok);
  if (failed?.result && !failed.result.ok) {
    return withSetCookies(
      NextResponse.json(
        failed.result.error ?? { message: "공지사항 목록 조회에 실패했습니다." },
        { status: failed.result.status || 500 }
      ),
      [...contestsResult.setCookies, ...failed.setCookies]
    );
  }

  const items = noticeResults.flatMap(({ contest, items: contestItems }) => {
    return contestItems.map((notice) => ({
      ...notice,
      contest_id: notice.contest_id ?? contest.id,
      contest_title: notice.contest_title ?? contest.title,
    }));
  });

  const filteredItems = items.filter((notice) => {
    const matchesSearch = search
      ? notice.title.toLowerCase().includes(search) ||
        (notice.contest_title ?? "").toLowerCase().includes(search)
      : true;
    const matchesStatus =
      status === "published"
        ? notice.is_published
        : status === "draft"
          ? !notice.is_published
          : true;

    return matchesSearch && matchesStatus;
  });

  filteredItems.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const start = (page - 1) * pageSize;
  const pagedItems = filteredItems.slice(start, start + pageSize);

  return withSetCookies(
    NextResponse.json({
      items: pagedItems,
      total: filteredItems.length,
      page,
      page_size: pageSize,
    }),
    [
      ...contestsResult.setCookies,
      ...noticeResults.flatMap(({ setCookies }) => setCookies),
    ]
  );
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    const isMultipart = contentType.includes("multipart/form-data");
    const body = isMultipart ? await req.formData() : await req.json();
    const requestSummary = isMultipart
      ? summarizeFormData(body as FormData)
      : {
          contest_id: body?.contest_id,
          title: body?.title,
          content_html_length: String(body?.content_html ?? "").length,
          is_published: body?.is_published,
          files: [],
        };

    const result = await apiFetch("/notices", {
      method: "POST",
      auth: true,
      body,
    });

    if (!result.ok) {
      logNoticeProxyError({
        action: "create failed",
        status: result.status,
        error: result.error,
        requestSummary,
      });

      return withSetCookies(
        NextResponse.json(
          publicErrorPayload(
            result.status,
            "공지사항 생성에 실패했습니다.",
            result.error
          ),
          { status: result.status || 500 }
        ),
        result.setCookies
      );
    }

    return withSetCookies(
      NextResponse.json(result.data, { status: 201 }),
      result.setCookies
    );
  } catch (error) {
    console.error("[notice-proxy] create exception", error);
    return withSetCookies(
      NextResponse.json(
        { message: SERVER_ERROR_MESSAGE },
        { status: 500 }
      ),
      []
    );
  }
}
