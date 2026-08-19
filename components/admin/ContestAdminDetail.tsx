"use client";

import {
  App,
  Card,
  Collapse,
  Form,
  Segmented,
  Select,
  Space,
  Tabs,
  Typography,
  Input,
  Button,
  Table,
  Popconfirm,
  Tag,
  Modal,
  Statistic,
  Switch,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import type { SortOrder } from "antd/es/table/interface";
import {
  DownloadOutlined,
  SearchOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Key } from "react";
import { apiFetchClient, apiFetchRawClient } from "@/lib/api/apiFetch.client";
import PrelimQuizPanel from "./prelim/PrelimQuizPanel";
import AdminFinalSubmissionsPanel from "./final/AdminFinalSubmissionsPanel";
import AdminSubmissionCompensationPanel from "./final/AdminSubmissionCompensationPanel";
import ContestBlocklistPanel from "./blocklist/ContestBlocklistPanel";
import ContestForm from "@/components/admin/ContestForm";
import RichTextEditor from "@/components/editor/RichTextEditor";
import { deleteAdminContest, updateAdminContest, uploadKubeflowSample, type ContestWritePayload } from "@/lib/api/admin.client";
import { useContest } from "@/lib/queries/useContest";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

type Stage = "prelim" | "final";
type StageFilter = "all" | Stage;
type ScoreSort = "prelim_score" | "final_score";
type ScoreSortOrder = "asc" | "desc";
type AdminContestTab = "overview" | "participants" | "prelim" | "final";
type ContestExportFile =
  | "participants.xlsx"
  | "prelim-scores.xlsx"
  | "final-scores.xlsx"
  | "finalist-node-labels.xlsx";

const ADMIN_CONTEST_TABS: AdminContestTab[] = [
  "overview",
  "participants",
  "prelim",
  "final",
];

function getTab(value: string | null): AdminContestTab {
  if (value === "blocklist") return "participants";
  return ADMIN_CONTEST_TABS.includes(value as AdminContestTab)
    ? (value as AdminContestTab)
    : "overview";
}


type PrelimSettingsFormValues = {
  preliminary_rules?: string;
  has_preliminary_labeling?: boolean;
  preliminary_labeling_url?: string;
};

type FinalSettingsFormValues = {
  final_rules?: string;
};

type ParticipantRow = {
  team_id: number;
  team_name: string;
  member_count?: number | null;
  leader_display_name?: string | null;
  leader_name?: string | null;
  leader_phone?: string | null;
  leader_email?: string | null;
  stage: Stage;
  prelim_score: number | null;
  final_score: number | null;
};

type ParticipantListOut = {
  items: ParticipantRow[];
  total: number;
  page: number;
  page_size: number;
  prelim_total?: number;
  final_total?: number;
  max_participants?: number | null;
  final_team_limit?: number | null;
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}


function contestToWritePayload(
  contest: NonNullable<ReturnType<typeof useContest>["data"]>,
  overrides: Partial<ContestWritePayload> = {}
): ContestWritePayload {
  return {
    slug: contest.slug,
    title: contest.title,
    summary: contest.summary ?? null,
    description: contest.description ?? null,
    description_format: contest.descriptionFormat,
    opened_at: contest.openedAt ?? null,
    registration_deadline_at: contest.registrationDeadlineAt ?? null,
    has_preliminary: contest.hasPreliminary,
    preliminary_start_at: contest.preliminaryStartAt ?? null,
    preliminary_end_at: contest.preliminaryEndAt ?? null,
    preliminary_result_at: contest.preliminaryResultAt ?? null,
    preliminary_rules: contest.preliminaryRules ?? null,
    has_preliminary_labeling: contest.hasPreliminaryLabeling,
    preliminary_labeling_url: contest.preliminaryLabelingUrl ?? null,
    final_start_at: contest.finalStartAt ?? null,
    final_end_at: contest.finalEndAt ?? null,
    final_result_at: contest.finalResultAt ?? null,
    final_rules: contest.finalRules ?? null,
    uses_kubeflow: contest.usesKubeflow,
    is_active: contest.isActive,
    higher_is_better: contest.higherIsBetter,
    submission_limit_count: contest.submissionLimitCount,
    submission_limit_reset_time: contest.submissionLimitResetTime,
    terms_title: contest.termsTitle ?? null,
    terms_content: contest.termsContent ?? null,
    terms_version: contest.termsVersion,
    ...overrides,
  };
}

async function apiGetParticipantsByStage(opts: {
  contestId: string;
  stage: Stage;
  q?: string;
  page: number;
  pageSize: number;
  sortBy?: ScoreSort;
  sortOrder?: ScoreSortOrder;
}): Promise<ParticipantListOut> {
  const sp = new URLSearchParams();
  sp.set("stage", opts.stage);
  sp.set("page", String(opts.page));
  sp.set("page_size", String(opts.pageSize));
  if (opts.q) sp.set("q", opts.q);
  if (opts.sortBy) {
    sp.set("sort_by", opts.sortBy);
    sp.set("sort_order", opts.sortOrder ?? "desc");
  }

  return apiFetchClient<ParticipantListOut>(
    `/api/proxy/admin/contests/${opts.contestId}/participants?${sp.toString()}`,
    { method: "GET" }
  );
}

async function apiGetAllParticipantsByStage(
  contestId: string,
  stage: Stage
): Promise<ParticipantListOut> {
  const pageSize = 100;
  const first = await apiGetParticipantsByStage({
    contestId,
    stage,
    page: 1,
    pageSize,
  });
  const pageCount = Math.ceil(first.total / pageSize);
  if (pageCount <= 1) return first;

  const remaining = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      apiGetParticipantsByStage({
        contestId,
        stage,
        page: index + 2,
        pageSize,
      })
    )
  );

  return {
    ...first,
    items: [first, ...remaining].flatMap((page) => page.items),
  };
}

function participantMatchesSearch(row: ParticipantRow, query: string) {
  const keyword = query.trim().toLocaleLowerCase("ko-KR");
  if (!keyword) return true;

  return [
    row.team_name,
    row.leader_display_name,
    row.leader_name,
    row.leader_email,
  ].some((value) =>
    String(value ?? "")
      .toLocaleLowerCase("ko-KR")
      .includes(keyword)
  );
}

async function apiGetParticipants(opts: {
  contestId: string;
  stage: StageFilter;
  q?: string;
  page: number;
  pageSize: number;
  sortBy?: ScoreSort;
  sortOrder?: ScoreSortOrder;
}): Promise<ParticipantListOut> {
  if (opts.q?.trim()) {
    const [prelim, final] = await Promise.all([
      apiGetAllParticipantsByStage(opts.contestId, "prelim"),
      apiGetAllParticipantsByStage(opts.contestId, "final"),
    ]);
    const filteredPrelim = prelim.items.filter((row) =>
      participantMatchesSearch(row, opts.q!)
    );
    const filteredFinal = final.items.filter((row) =>
      participantMatchesSearch(row, opts.q!)
    );
    const combined =
      opts.stage === "prelim"
        ? filteredPrelim
        : opts.stage === "final"
          ? filteredFinal
          : [...filteredFinal, ...filteredPrelim];

    if (opts.sortBy) {
      const sortBy = opts.sortBy;
      combined.sort((a, b) => {
        const aScore = getParticipantScore(a, sortBy);
        const bScore = getParticipantScore(b, sortBy);
        if (aScore == null) return bScore == null ? 0 : 1;
        if (bScore == null) return -1;
        return opts.sortOrder === "asc" ? aScore - bScore : bScore - aScore;
      });
    }

    const start = (opts.page - 1) * opts.pageSize;
    return {
      items: combined.slice(start, start + opts.pageSize),
      total: combined.length,
      page: opts.page,
      page_size: opts.pageSize,
      prelim_total: filteredPrelim.length,
      final_total: filteredFinal.length,
      max_participants:
        prelim.max_participants ?? final.max_participants ?? null,
      final_team_limit:
        final.final_team_limit ?? prelim.final_team_limit ?? null,
    };
  }

  if (opts.stage !== "all") {
    const otherStage: Stage = opts.stage === "prelim" ? "final" : "prelim";
    const [current, other] = await Promise.all([
      apiGetParticipantsByStage({ ...opts, stage: opts.stage }),
      apiGetParticipantsByStage({
        contestId: opts.contestId,
        stage: otherStage,
        q: opts.q,
        page: 1,
        pageSize: 1,
      }),
    ]);

    return {
      ...current,
      prelim_total: opts.stage === "prelim" ? current.total : other.total,
      final_total: opts.stage === "final" ? current.total : other.total,
      total: current.total,
    };
  }

  const fetchSize = Math.max(opts.page * opts.pageSize, opts.pageSize);
  const [prelim, final] = await Promise.all([
    apiGetParticipantsByStage({
      contestId: opts.contestId,
      stage: "prelim",
      q: opts.q,
      page: 1,
      pageSize: fetchSize,
      sortBy: opts.sortBy,
      sortOrder: opts.sortOrder,
    }),
    apiGetParticipantsByStage({
      contestId: opts.contestId,
      stage: "final",
      q: opts.q,
      page: 1,
      pageSize: fetchSize,
      sortBy: opts.sortBy,
      sortOrder: opts.sortOrder,
    }),
  ]);

  const combined = [...final.items, ...prelim.items];
  if (opts.sortBy) {
    const sortBy = opts.sortBy;
    combined.sort((a, b) => {
      const aScore = getParticipantScore(a, sortBy);
      const bScore = getParticipantScore(b, sortBy);
      if (aScore == null) return bScore == null ? 0 : 1;
      if (bScore == null) return -1;
      return opts.sortOrder === "asc" ? aScore - bScore : bScore - aScore;
    });
  }
  const start = (opts.page - 1) * opts.pageSize;
  const end = start + opts.pageSize;

  return {
    items: combined.slice(start, end),
    total: prelim.total + final.total,
    page: opts.page,
    page_size: opts.pageSize,
    prelim_total: prelim.total,
    final_total: final.total,
    max_participants: prelim.max_participants ?? final.max_participants ?? null,
    final_team_limit: final.final_team_limit ?? prelim.final_team_limit ?? null,
  };
}

function getParticipantScore(
  row: ParticipantRow,
  score: ScoreSort
) {
  return score === "prelim_score"
    ? row.prelim_score
    : row.final_score ?? null;
}

function formatParticipantScore(value: number | null) {
  return value == null
    ? "-"
    : new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 4 }).format(value);
}

async function apiPromote(opts: { contestId: string; teamId: number }) {
  return apiFetchClient<ParticipantRow>(
    `/api/proxy/admin/contests/${opts.contestId}/teams/${opts.teamId}/promote`,
    { method: "POST" }
  );
}

async function apiDemote(opts: { contestId: string; teamId: number }) {
  return apiFetchClient<ParticipantRow>(
    `/api/proxy/admin/contests/${opts.contestId}/teams/${opts.teamId}/demote`,
    { method: "POST" }
  );
}

async function apiDeleteTeam(opts: { contestId: string; teamId: number }) {
  return apiFetchClient<void>(
    `/api/proxy/admin/contests/${opts.contestId}/teams/${opts.teamId}`,
    { method: "DELETE" }
  );
}

async function downloadKubeflowBundle(opts: {
  contestId: string;
  gpuQuota?: number;
  useGpu?: boolean;
  adminOwner?: string;
}) {
  const sp = new URLSearchParams();
  sp.set("contest_id", opts.contestId);
  sp.set("gpu_quota", String(opts.gpuQuota ?? 1));
  sp.set("use_gpu", String(opts.useGpu ?? true));
  sp.set("admin_owner", opts.adminOwner ?? "admin@example.com");

  const res = await apiFetchRawClient(
    `/api/proxy/admin/kubeflow/finalists/bundle.yaml?${sp.toString()}`,
    {
      method: "GET",
    }
  );

  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    const payload = ct.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    throw new Error(payload?.detail || payload?.message || "다운로드 실패");
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kubeflow-finalists-c${opts.contestId}.yaml`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

async function downloadContestExport(
  contestId: string,
  filename: ContestExportFile
) {
  const res = await apiFetchRawClient(
    `/api/proxy/admin/contests/${contestId}/exports/${filename}`,
    { method: "GET" }
  );

  if (!res.ok) {
    const contentType = res.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);
    throw new Error(
      payload?.detail || payload?.message || "Excel 다운로드에 실패했습니다."
    );
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

async function downloadAllCertificates(contestId: string) {
  const response = await apiFetchRawClient(
    `/api/proxy/admin/contests/${contestId}/certificates.zip`,
    { method: "GET" }
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
    if (response.status === 404) {
      throw new Error("다운로드할 증명서가 없습니다.");
    }
    throw new Error(
      payload?.detail || payload?.message || payload || "증명서 다운로드 실패"
    );
  }

  const blob = await response.blob();
  const signature = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  const isZip =
    signature[0] === 0x50 &&
    signature[1] === 0x4b &&
    [0x03, 0x05, 0x07].includes(signature[2]);
  if (!isZip) {
    throw new Error("서버가 올바른 ZIP 파일을 반환하지 않았습니다.");
  }

  const disposition = response.headers.get("content-disposition") ?? "";
  const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filenameMatch?.[1] ?? `contest-${contestId}-certificates.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

async function downloadFinalBestSubmissions(contestId: string) {
  const response = await apiFetchRawClient(
    `/api/proxy/admin/contests/${contestId}/final-submissions/best.zip`,
    { method: "GET" }
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
    if (response.status === 404) {
      throw new Error("다운로드할 본선 제출 파일이 없습니다.");
    }
    throw new Error(
      payload?.detail || payload?.message || payload || "본선 제출 파일 다운로드 실패"
    );
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filenameMatch?.[1] ?? `contest-${contestId}-final-best-submissions.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

export default function ContestAdminDetail() {
  const { message } = App.useApp();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const contestId = params?.id;
  const numericContestId = Number(contestId);
  const hasValidContestId = Number.isInteger(numericContestId) && numericContestId > 0;
  const { data: contest, isLoading: contestLoading } = useContest(numericContestId);
  const [prelimSettingsForm] = Form.useForm<PrelimSettingsFormValues>();
  const preliminaryRulesDraft = Form.useWatch("preliminary_rules", prelimSettingsForm);
  const hasPreliminaryLabelingDraft =
    Form.useWatch("has_preliminary_labeling", prelimSettingsForm) ??
    contest?.hasPreliminaryLabeling ??
    Boolean(contest?.preliminaryLabelingUrl);
  const [finalSettingsForm] = Form.useForm<FinalSettingsFormValues>();
  const finalRulesDraft = Form.useWatch("final_rules", finalSettingsForm);

  const activeTab = getTab(searchParams.get("tab"));
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSlug, setDeleteSlug] = useState("");

  const [stage, setStage] = useState<StageFilter>("all");
  const [scoreSort, setScoreSort] = useState<{
    field?: ScoreSort;
    order?: ScoreSortOrder;
  }>({});
  const [q, setQ] = useState("");
  const { page, pageSize, setPagination, resetPage } = useUrlPagination({
    pageParam: "participantPage",
    pageSizeParam: "participantPageSize",
  });

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<ParticipantRow[]>([]);
  const [total, setTotal] = useState(0);
  const [prelimTotal, setPrelimTotal] = useState(0);
  const [finalTotal, setFinalTotal] = useState(0);
  const [maxParticipants, setMaxParticipants] = useState<number | null>(null);
  const [finalTeamLimit, setFinalTeamLimit] = useState<number | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<Key[]>([]);
  const [blocklistOpen, setBlocklistOpen] = useState(false);
  const [downloadingExport, setDownloadingExport] =
    useState<ContestExportFile | null>(null);
  const [certificatesDownloading, setCertificatesDownloading] = useState(false);
  const [finalBestSubmissionsDownloading, setFinalBestSubmissionsDownloading] =
    useState(false);

  const handleDownloadExport = async (
    filename: ContestExportFile,
    label: string
  ) => {
    if (!contestId || downloadingExport) return;
    setDownloadingExport(filename);
    try {
      await downloadContestExport(contestId, filename);
      message.success(`${label} Excel 다운로드를 시작했습니다.`);
    } catch (error) {
      message.error(getErrorMessage(error, `${label} Excel 다운로드 실패`));
    } finally {
      setDownloadingExport(null);
    }
  };

  const handleDownloadAllCertificates = async () => {
    if (!contestId || certificatesDownloading) return;
    setCertificatesDownloading(true);
    try {
      await downloadAllCertificates(contestId);
      message.success("전체 증명서 ZIP 다운로드를 시작했습니다.");
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "증명서 다운로드 실패"
      );
    } finally {
      setCertificatesDownloading(false);
    }
  };

  const handleDownloadFinalBestSubmissions = async () => {
    if (!contestId || finalBestSubmissionsDownloading) return;
    setFinalBestSubmissionsDownloading(true);
    try {
      await downloadFinalBestSubmissions(contestId);
      message.success("본선 최고점수 제출 파일 ZIP 다운로드를 시작했습니다.");
    } catch (error) {
      message.error(
        getErrorMessage(error, "본선 최고점수 제출 파일 다운로드 실패")
      );
    } finally {
      setFinalBestSubmissionsDownloading(false);
    }
  };

  const handleTabChange = (tab: AdminContestTab) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("tab", tab);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const updateMutation = useMutation({
    mutationFn: async ({ payload, sampleFile }: { payload: ContestWritePayload; sampleFile?: File }) => {
      const updated = await updateAdminContest(numericContestId, payload);
      if (sampleFile) await uploadKubeflowSample(numericContestId, sampleFile);
      return updated;
    },
    onSuccess: () => {
      message.success("경진대회를 수정했습니다.");
      setEditOpen(false);
      queryClient.invalidateQueries({ queryKey: ["contest", numericContestId] });
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : "경진대회 수정에 실패했습니다.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteAdminContest(numericContestId),
    onSuccess: () => {
      message.success("경진대회를 삭제했습니다.");
      router.push("/admin/contests");
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : "경진대회 삭제에 실패했습니다.");
    },
  });

  useEffect(() => {
    if (!contest) return;
    prelimSettingsForm.setFieldsValue({
      preliminary_rules: contest.preliminaryRules ?? "",
      has_preliminary_labeling:
        contest.hasPreliminaryLabeling ?? Boolean(contest.preliminaryLabelingUrl),
      preliminary_labeling_url: contest.preliminaryLabelingUrl ?? "",
    });
    finalSettingsForm.setFieldsValue({
      final_rules: contest.finalRules ?? "",
    });
  }, [contest, prelimSettingsForm, finalSettingsForm]);

  const handlePrelimSettingsSubmit = (values: PrelimSettingsFormValues) => {
    if (!contest) return;

    const hasPreliminaryLabeling = values.has_preliminary_labeling === true;

    updateMutation.mutate({
      payload: contestToWritePayload(contest, {
        has_preliminary_labeling: hasPreliminaryLabeling,
        preliminary_rules: values.preliminary_rules?.trim() || null,
        preliminary_labeling_url: hasPreliminaryLabeling
          ? values.preliminary_labeling_url?.trim() || null
          : null,
      }),
    });
  };

  const handleFinalSettingsSubmit = (values: FinalSettingsFormValues) => {
    if (!contest) return;

    updateMutation.mutate({
      payload: contestToWritePayload(contest, {
        final_rules: values.final_rules?.trim() || null,
      }),
    });
  };

  const load = useCallback(async (opts?: {
    resetPage?: boolean;
    query?: string;
  }) => {
    const nextPage = opts?.resetPage ? 1 : page;
    const searchQuery = opts?.query ?? q;
    if (!contestId || contestId === "undefined") return;

    setLoading(true);
    try {
      const data = await apiGetParticipants({
        contestId,
        stage,
        q: searchQuery.trim() || undefined,
        page: nextPage,
        pageSize,
        sortBy: scoreSort.field,
        sortOrder: scoreSort.order,
      });
      setRows(data.items);
      setTotal(data.total);
      setPrelimTotal(data.prelim_total ?? data.items.filter((item) => item.stage === "prelim").length);
      setFinalTotal(data.final_total ?? data.items.filter((item) => item.stage === "final").length);
      setMaxParticipants(data.max_participants ?? null);
      setFinalTeamLimit(data.final_team_limit ?? null);
      if (opts?.resetPage) resetPage();
      setSelectedTeamIds([]);
    } catch (error: unknown) {
      message.error(getErrorMessage(error, "목록 로드 실패"));
    } finally {
      setLoading(false);
    }
  }, [contestId, page, pageSize, q, scoreSort.field, scoreSort.order, stage, message, resetPage]);

  // stage 바뀌면 1페이지로 다시 로드
  useEffect(() => {
    void load({ resetPage: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    void load({ resetPage: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoreSort.field, scoreSort.order]);

  // page/pageSize 바뀌면 로드
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  const runTeamAction = useCallback(async (
    teamIds: number[],
    action: "promote" | "demote" | "delete"
  ) => {
    if (!contestId || teamIds.length === 0) return;

    setLoading(true);
    try {
      for (const teamId of teamIds) {
        if (action === "promote") await apiPromote({ contestId, teamId });
        if (action === "demote") await apiDemote({ contestId, teamId });
        if (action === "delete") await apiDeleteTeam({ contestId, teamId });
      }

      const label =
        action === "promote"
          ? "본선 진출자로 승격했습니다."
          : action === "demote"
            ? "예선 참가자로 강등했습니다."
            : "참가팀을 삭제했습니다.";
      message.success(label);
      await load();
    } catch (error: unknown) {
      message.error(getErrorMessage(error, "작업 실패"));
    } finally {
      setLoading(false);
    }
  }, [contestId, load, message]);

  const columns: ColumnsType<ParticipantRow> = useMemo(() => {
    const scoreColumns: ColumnsType<ParticipantRow> =
      stage === "prelim"
        ? [
            {
              title: "예선 점수",
              key: "prelim_score",
              width: 120,
              align: "right",
              sorter: true,
              sortDirections: ["descend", "ascend"],
              sortOrder:
                scoreSort.field === "prelim_score"
                  ? scoreSort.order === "asc"
                    ? "ascend"
                    : "descend"
                  : null,
              render: (_value: unknown, row: ParticipantRow) =>
                formatParticipantScore(row.prelim_score),
            },
          ]
        : stage === "final"
          ? [
              {
                title: "본선 점수",
                key: "final_score",
                width: 120,
                align: "right",
                sorter: true,
                sortDirections: ["descend", "ascend"],
                sortOrder:
                  scoreSort.field === "final_score"
                    ? scoreSort.order === "asc"
                      ? "ascend"
                      : "descend"
                    : null,
                render: (_value: unknown, row: ParticipantRow) =>
                  formatParticipantScore(row.final_score),
              },
            ]
          : [
              {
                title: "예선 점수",
                key: "prelim_score",
                width: 120,
                align: "right",
                render: (_value: unknown, row: ParticipantRow) =>
                  formatParticipantScore(row.prelim_score),
              },
              {
                title: "본선 점수",
                key: "final_score",
                width: 120,
                align: "right",
                render: (_value: unknown, row: ParticipantRow) =>
                  formatParticipantScore(row.final_score),
              },
            ];

    return [
      {
        title: "팀 ID",
        dataIndex: "team_id",
        key: "team_id",
        width: 92,
        render: (value: number) => `#${String(value).padStart(2, "0")}`,
      },
      {
        title: "팀명",
        dataIndex: "team_name",
        key: "team_name",
        width: 220,
        render: (value: string, row: ParticipantRow) => (
          <Space orientation="vertical" size={0}>
            <Typography.Link
              strong
              onClick={(event) => {
                event.stopPropagation();
                router.push(`/admin/contests/${contestId}/participants/${row.team_id}`);
              }}
            >
              {value}
            </Typography.Link>
            <Typography.Text type="secondary">
              {row.member_count != null ? `${row.member_count}명` : "-"}
            </Typography.Text>
          </Space>
        ),
      },
      {
        title: "팀장",
        key: "leader",
        width: 260,
        render: (_value: unknown, r: ParticipantRow) => (
          <Space orientation="vertical" size={0}>
            <Typography.Text>{r.leader_display_name || r.leader_name || "-"}</Typography.Text>
            <Typography.Text type="secondary">{r.leader_email || "-"}</Typography.Text>
          </Space>
        ),
      },
      {
        title: "연락처",
        dataIndex: "leader_phone",
        key: "leader_phone",
        width: 160,
        render: (value: string | null) => (
          <Typography.Text style={{ whiteSpace: "nowrap" }}>{value || "-"}</Typography.Text>
        ),
      },
      ...scoreColumns,
      {
        title: "상태",
        dataIndex: "stage",
        key: "stage",
        width: 130,
        render: (value: Stage) =>
          value === "final" ? <Tag color="blue">본선 진출</Tag> : <Tag>예선</Tag>,
      },
      {
        title: "액션",
        key: "action",
        width: 110,
        render: (_value: unknown, row: ParticipantRow) => (
          <Space size={8} onClick={(event) => event.stopPropagation()}>
            {row.stage === "prelim" ? (
              <Popconfirm
                title="본선 진출자로 승격할까요?"
                okText="승격"
                cancelText="취소"
                onConfirm={() => runTeamAction([row.team_id], "promote")}
              >
                <Button>승격</Button>
              </Popconfirm>
            ) : (
              <Popconfirm
                title="예선 참가자로 강등할까요?"
                okText="강등"
                cancelText="취소"
                onConfirm={() => runTeamAction([row.team_id], "demote")}
              >
                <Button danger>강등</Button>
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ];
  }, [contestId, router, runTeamAction, scoreSort.field, scoreSort.order, stage]);

  if (!hasValidContestId) {
    return <div>Missing contest id</div>;
  }

  const scheduleRows = contest
    ? [
        ["대회 오픈", contest.openedAt],
        ["참가 신청 마감", contest.registrationDeadlineAt],
        ...(contest.hasPreliminary
          ? [
              ["예선 시작", contest.preliminaryStartAt],
              ["예선 마감", contest.preliminaryEndAt],
              ["예선 결과 발표", contest.preliminaryResultAt],
            ]
          : []),
        ["본선 시작", contest.finalStartAt],
        ["본선 마감", contest.finalEndAt],
        ["본선 결과 발표", contest.finalResultAt],
      ]
    : [];

  const visibleActiveTab =
    contest?.hasPreliminary === false && activeTab === "prelim"
      ? "overview"
      : activeTab;

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {contest?.title ?? "경진대회"}
        </Typography.Title>
        <Tag color="default">ID: {contestId}</Tag>
        {contest?.slug ? <Tag color="blue">{contest.slug}</Tag> : null}
      </div>

      <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: 16 }}>
        <Tabs
          activeKey={visibleActiveTab}
          onChange={(k) => handleTabChange(k as AdminContestTab)}
          items={[
            {
              key: "overview",
              label: "개요",
              children: (
                <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <Button onClick={() => setEditOpen(true)} disabled={contestLoading || !contest}>
                      수정
                    </Button>
                    <Button danger onClick={() => setDeleteOpen(true)} disabled={!contest}>
                      삭제
                    </Button>
                  </div>
                  <Card style={{ borderRadius: 12 }} loading={contestLoading}>
                    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                      <Typography.Text>
                        상태: <Tag>{contest?.status ?? "-"}</Tag>
                        {contest?.isActive ? <Tag color="green">활성</Tag> : <Tag>비활성</Tag>}
                        {contest?.hasPreliminary ? <Tag color="blue">예선 있음</Tag> : <Tag>예선 없음</Tag>}
                      </Typography.Text>
                      <Typography.Text>
                        제출 제한: 하루 {contest?.submissionLimitCount ?? 5}회, 초기화 시각{" "}
                        {contest?.submissionLimitResetTime ?? "00:00:00"}
                      </Typography.Text>
                      <Typography.Text>
                        한 줄 소개: {contest?.summary || "-"}
                      </Typography.Text>
                      <Typography.Text>
                        약관: {contest?.termsContent ? ` (버전 )` : "없음"}
                      </Typography.Text>
                    </Space>
                  </Card>

                  <Card title="일정" style={{ borderRadius: 12 }}>
                    <Space orientation="vertical" size={8} style={{ width: "100%" }}>
                      {scheduleRows.map(([label, value]) => (
                        <div key={label} style={{ display: "flex", gap: 16 }}>
                          <Typography.Text strong style={{ width: 140 }}>
                            {label}
                          </Typography.Text>
                          <Typography.Text type={value ? undefined : "secondary"}>
                            {value ? new Date(value).toLocaleString() : "-"}
                          </Typography.Text>
                        </div>
                      ))}
                    </Space>
                  </Card>

                  {contest?.termsContent ? (
                    <Card title="약관" style={{ borderRadius: 12 }}>
                      <div className="notice-editor-content" dangerouslySetInnerHTML={{ __html: contest.termsContent }} />
                      <Typography.Text type="secondary">버전: {contest.termsVersion}</Typography.Text>
                    </Card>
                  ) : null}

                  <Card title="설명" style={{ borderRadius: 12 }}>
                    {contest?.descriptionFormat === "html" ? (
                      <div className="notice-editor-content" dangerouslySetInnerHTML={{ __html: contest.description ?? "" }} />
                    ) : (
                      <Typography.Paragraph style={{ whiteSpace: "pre-wrap" }}>
                        {contest?.description || "설명이 없습니다."}
                      </Typography.Paragraph>
                    )}
                  </Card>
                </Space>
              ),
            },
            {
              key: "participants",
              label: "참가자",
              children: (
                <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                  <div
                    style={{
                      display: "grid",
                      gap: 16,
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    }}
                  >
                    <Card>
                      <Statistic title="전체 팀" value={total} prefix={<TeamOutlined />} />
                    </Card>
                    <Card>
                      <Statistic
                        title="예선 참가"
                        value={prelimTotal}
                        suffix={maxParticipants ? `/ ${maxParticipants}` : undefined}
                      />
                    </Card>
                    <Card>
                      <Statistic
                        title="본선 진출"
                        value={finalTotal}
                        suffix={finalTeamLimit ? `/ ${finalTeamLimit}` : undefined}
                      />
                    </Card>
                  </div>

                  <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                    <Segmented
                      value={stage}
                      onChange={(v) => {
                        setStage(v as StageFilter);
                        setScoreSort({});
                        setPagination(1, pageSize);
                      }}
                      options={[
                        { label: `전체 ${total}`, value: "all" },
                        { label: `예선만 ${prelimTotal}`, value: "prelim" },
                        { label: `본선 진출 ${finalTotal}`, value: "final" },
                      ]}
                    />
                    <div style={{ flex: 1 }} />
                    <Select
                      aria-label="성적 정렬"
                      value={
                        scoreSort.field && scoreSort.order
                          ? `${scoreSort.field}:${scoreSort.order}`
                          : "default"
                      }
                      onChange={(value) => {
                        setPagination(1, pageSize);
                        if (value === "default") {
                          setScoreSort({});
                          return;
                        }

                        const [field, order] = value.split(":") as [
                          ScoreSort,
                          ScoreSortOrder,
                        ];
                        setStage(field === "prelim_score" ? "prelim" : "final");
                        setScoreSort({ field, order });
                      }}
                      style={{ width: 190 }}
                      options={[
                        { label: "참가 신청 순", value: "default" },
                        {
                          label: "예선 성적 높은 순",
                          value: "prelim_score:desc",
                        },
                        {
                          label: "예선 성적 낮은 순",
                          value: "prelim_score:asc",
                        },
                        {
                          label: "본선 성적 높은 순",
                          value: "final_score:desc",
                        },
                        {
                          label: "본선 성적 낮은 순",
                          value: "final_score:asc",
                        },
                      ]}
                    />
                    <Input
                      prefix={<SearchOutlined />}
                      placeholder="팀명, 팀장명, 이메일로 검색"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      onPressEnter={() =>
                        void load({ resetPage: true, query: q })
                      }
                      style={{ maxWidth: 360 }}
                    />
                    <Button
                      onClick={() =>
                        void load({ resetPage: true, query: q })
                      }
                    >
                      검색
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      loading={downloadingExport === "participants.xlsx"}
                      disabled={downloadingExport !== null}
                      onClick={() =>
                        void handleDownloadExport(
                          "participants.xlsx",
                          "참가자 명단"
                        )
                      }
                    >
                      참가자 Excel
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      loading={certificatesDownloading}
                      disabled={certificatesDownloading}
                      onClick={() => void handleDownloadAllCertificates()}
                    >
                      전체 증명서 다운로드
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={async () => {
                        try {
                          await downloadKubeflowBundle({
                            contestId,
                            gpuQuota: 1,
                            useGpu: true,
                            adminOwner: "admin@example.com",
                          });
                          message.success("Kubeflow 설정파일 다운로드 완료");
                        } catch (error: unknown) {
                          message.error(getErrorMessage(error, "설정파일 다운로드 실패"));
                        }
                      }}
                    >
                      YAML 다운로드
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      loading={downloadingExport === "finalist-node-labels.xlsx"}
                      disabled={downloadingExport !== null}
                      onClick={() =>
                        void handleDownloadExport(
                          "finalist-node-labels.xlsx",
                          "본선 팀 노드 라벨링"
                        )
                      }
                    >
                      노드 라벨링 Excel
                    </Button>
                  </div>

                  {selectedTeamIds.length > 0 ? (
                    <Card size="small" style={{ background: "rgba(0, 65, 144, 0.06)" }}>
                      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                        <Typography.Text strong>
                          {selectedTeamIds.length}개 팀 선택됨
                        </Typography.Text>
                        <div style={{ flex: 1 }} />
                        <Popconfirm
                          title="선택한 팀을 본선 진출자로 승격할까요?"
                          okText="승격"
                          cancelText="취소"
                          onConfirm={() => runTeamAction(selectedTeamIds.map(Number), "promote")}
                        >
                          <Button>본선 승급</Button>
                        </Popconfirm>
                        <Popconfirm
                          title="선택한 팀을 예선 참가자로 강등할까요?"
                          okText="강등"
                          cancelText="취소"
                          onConfirm={() => runTeamAction(selectedTeamIds.map(Number), "demote")}
                        >
                          <Button danger>예선 강등</Button>
                        </Popconfirm>
                      </div>
                    </Card>
                  ) : null}

                  <Table
                    rowKey="team_id"
                    loading={loading}
                    columns={columns}
                    dataSource={rows}
                    onChange={(_pagination, _filters, sorter, extra) => {
                      if (extra.action !== "sort") return;
                      const currentSorter = Array.isArray(sorter) ? sorter[0] : sorter;
                      const field =
                        currentSorter?.columnKey === "prelim_score" ||
                        currentSorter?.columnKey === "final_score"
                          ? currentSorter.columnKey
                          : undefined;
                      const order = currentSorter?.order as SortOrder;

                      setPagination(1, pageSize);
                      setScoreSort({
                        field,
                        order:
                          order === "ascend"
                            ? "asc"
                            : order === "descend"
                              ? "desc"
                              : undefined,
                      });
                    }}
                    rowSelection={{
                      selectedRowKeys: selectedTeamIds,
                      onChange: setSelectedTeamIds,
                    }}
                    onRow={(record) => ({
                      style: { cursor: "pointer" },
                      onClick: (event) => {
                        const target = event.target as HTMLElement;
                        if (target.closest(".ant-table-selection-column")) return;
                        router.push(`/admin/contests/${contestId}/participants/${record.team_id}`);
                      },
                    })}
                    pagination={{
                      current: page,
                      pageSize,
                      total,
                      showSizeChanger: true,
                      onChange: (p, ps) => {
                        setPagination(p, ps);
                      },
                    }}
                  />
                  <Collapse
                    onChange={(keys) => {
                      const nextKeys = Array.isArray(keys) ? keys : [keys];
                      setBlocklistOpen(nextKeys.includes("blocklist"));
                    }}
                    items={[
                      {
                        key: "blocklist",
                        label: "참가 차단 관리",
                        children: (
                          <ContestBlocklistPanel
                            contestId={numericContestId}
                            enabled={blocklistOpen}
                          />
                        ),
                      },
                    ]}
                  />
                </Space>
              ),
            },
            ...(contest?.hasPreliminary !== false
              ? [
                  {
                    key: "prelim",
                    label: "예선",
                    children: (
                <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                  <Card title="예선 안내 / 레이블링 설정" style={{ borderRadius: 12 }}>
                    <Form<PrelimSettingsFormValues>
                      form={prelimSettingsForm}
                      layout="vertical"
                      onFinish={handlePrelimSettingsSubmit}
                    >
                      <Form.Item name="preliminary_rules" label="예선 안내 / 규칙">
                        <RichTextEditor
                          value={preliminaryRulesDraft ?? contest?.preliminaryRules ?? ""}
                          onChange={(value) => {
                            prelimSettingsForm.setFieldValue("preliminary_rules", value);
                          }}
                          minHeight={300}
                        />
                      </Form.Item>
                      <Form.Item
                        name="has_preliminary_labeling"
                        label="레이블링 사용 여부"
                        valuePropName="checked"
                      >
                        <Switch />
                      </Form.Item>
                      {hasPreliminaryLabelingDraft ? (
                        <Form.Item
                          name="preliminary_labeling_url"
                          label="레이블링 URL"
                          rules={[
                            { required: true, message: "레이블링 URL을 입력해 주세요." },
                            { type: "url", message: "올바른 URL을 입력해 주세요." },
                          ]}
                        >
                          <Input placeholder="https://label.example.com/contests/wheat-2026" />
                        </Form.Item>
                      ) : null}
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={updateMutation.isPending}
                          disabled={!contest}
                        >
                          예선 설정 저장
                        </Button>
                      </div>
                    </Form>
                  </Card>
                  <PrelimQuizPanel contestId={Number(contestId)} />
                </Space>
                    ),
                  },
                ]
              : []),
            {
              key: "final",
              label: "본선",
              children: (
                <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                  <Card title="본선 안내 / 규칙 설정" style={{ borderRadius: 12 }}>
                    <Form<FinalSettingsFormValues>
                      form={finalSettingsForm}
                      layout="vertical"
                      onFinish={handleFinalSettingsSubmit}
                    >
                      <Form.Item name="final_rules" label="본선 안내 / 규칙">
                        <RichTextEditor
                          value={finalRulesDraft ?? contest?.finalRules ?? ""}
                          onChange={(value) => {
                            finalSettingsForm.setFieldValue("final_rules", value);
                          }}
                          minHeight={300}
                        />
                      </Form.Item>
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={updateMutation.isPending}
                          disabled={!contest}
                        >
                          본선 설정 저장
                        </Button>
                      </div>
                    </Form>
                  </Card>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <Button
                      icon={<DownloadOutlined />}
                      loading={downloadingExport === "final-scores.xlsx"}
                      disabled={downloadingExport !== null}
                      onClick={() =>
                        void handleDownloadExport(
                          "final-scores.xlsx",
                          "본선 점수"
                        )
                      }
                    >
                      본선 점수 Excel
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      loading={finalBestSubmissionsDownloading}
                      disabled={finalBestSubmissionsDownloading}
                      onClick={() => void handleDownloadFinalBestSubmissions()}
                    >
                      팀별 최고점수 제출 파일 ZIP
                    </Button>
                  </div>
                  <AdminFinalSubmissionsPanel
                    contestId={Number(contestId)}
                    higherIsBetter={contest?.higherIsBetter ?? true}
                  />
                  <Card title="일일 제출 횟수 보정" style={{ borderRadius: 12 }}>
                    <AdminSubmissionCompensationPanel contestId={Number(contestId)} />
                  </Card>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="경진대회 수정"
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        footer={null}
        width={900}
        destroyOnHidden
      >
        {contest ? (
          <ContestForm
            initialContest={contest}
            submitLabel="수정 저장"
            submitting={updateMutation.isPending}
            onSubmit={(payload, sampleFile) => updateMutation.mutate({ payload, sampleFile })}
            onCancel={() => setEditOpen(false)}
          />
        ) : null}
      </Modal>

      <Modal
        title="경진대회 삭제"
        open={deleteOpen}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteSlug("");
        }}
        okText="삭제"
        okButtonProps={{
          danger: true,
          disabled: deleteSlug !== contest?.slug,
          loading: deleteMutation.isPending,
        }}
        onOk={() => deleteMutation.mutate()}
      >
        <Space orientation="vertical" size={12} style={{ width: "100%" }}>
          <Typography.Text>
            대회 <Typography.Text strong>{contest?.title}</Typography.Text> (
            <Typography.Text code>{contest?.slug}</Typography.Text>) 를 삭제합니다.
          </Typography.Text>
          <Typography.Text type="danger">
            하위 리소스가 함께 삭제될 수 있습니다. 삭제하려면 slug를 입력하세요.
          </Typography.Text>
          <Input value={deleteSlug} onChange={(e) => setDeleteSlug(e.target.value)} />
        </Space>
      </Modal>
    </Space>
  );
}
