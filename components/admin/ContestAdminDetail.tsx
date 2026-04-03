"use client";

import {
  App,
  Card,
  Segmented,
  Space,
  Tabs,
  Typography,
  Input,
  Button,
  Table,
  Popconfirm,
  Tag,
} from "antd";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PrelimQuizPanel from "./prelim/PrelimQuizPanel";

type Stage = "prelim" | "final";

type ParticipantRow = {
  team_id: number;
  team_name: string;
  leader_display_name?: string | null;
  leader_name?: string | null;
  leader_phone?: string | null;
  leader_email?: string | null;
  stage: Stage;
};

type ParticipantListOut = {
  items: ParticipantRow[];
  total: number;
  page: number;
  page_size: number;
};

async function apiGetParticipants(opts: {
  contestId: string;
  stage: Stage;
  q?: string;
  page: number;
  pageSize: number;
}): Promise<ParticipantListOut> {
  const sp = new URLSearchParams();
  sp.set("stage", opts.stage);
  sp.set("page", String(opts.page));
  sp.set("page_size", String(opts.pageSize));
  if (opts.q) sp.set("q", opts.q);

  const res = await fetch(
    `/api/proxy/admin/contests/${opts.contestId}/participants?${sp.toString()}`,
    { credentials: "include" }
  );

  const ct = res.headers.get("content-type") || "";
  const payload = ct.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const msg = payload?.detail || payload?.message || "Failed to fetch participants";
    throw new Error(msg);
  }
  return payload as ParticipantListOut;
}

async function apiPromote(opts: { contestId: string; teamId: number }) {
  const res = await fetch(
    `/api/proxy/admin/contests/${opts.contestId}/teams/${opts.teamId}/promote`,
    { method: "POST", credentials: "include" }
  );

  const ct = res.headers.get("content-type") || "";
  const payload = ct.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const msg = payload?.detail || payload?.message || "Promote failed";
    throw new Error(msg);
  }
  return payload as ParticipantRow;
}

async function apiDemote(opts: { contestId: string; teamId: number }) {
  const res = await fetch(
    `/api/proxy/admin/contests/${opts.contestId}/teams/${opts.teamId}/demote`,
    { method: "POST", credentials: "include" }
  );

  const ct = res.headers.get("content-type") || "";
  const payload = ct.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const msg = payload?.detail || payload?.message || "Demote failed";
    throw new Error(msg);
  }
  return payload as ParticipantRow;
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

  const res = await fetch(
    `/api/proxy/admin/kubeflow/finalists/bundle.yaml?${sp.toString()}`,
    {
      method: "GET",
      credentials: "include",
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

export default function ContestAdminDetail() {
  const { message } = App.useApp();
  const params = useParams<{ id: string }>();
  const contestId = params?.id;

  // ✅ 방어
  if (!contestId || contestId === "undefined") {
    return <div>Missing contest id</div>;
  }

  const [activeTab, setActiveTab] = useState<"overview" | "participants" | "prelim" | "final">(
    "participants"
  );

  const [stage, setStage] = useState<Stage>("prelim");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<ParticipantRow[]>([]);
  const [total, setTotal] = useState(0);

  const load = async (opts?: { resetPage?: boolean }) => {
    const nextPage = opts?.resetPage ? 1 : page;

    setLoading(true);
    try {
      const data = await apiGetParticipants({
        contestId,
        stage,
        q: q.trim() || undefined,
        page: nextPage,
        pageSize,
      });
      setRows(data.items);
      setTotal(data.total);
      if (opts?.resetPage) setPage(1);
    } catch (e: any) {
      message.error(e?.message || "목록 로드 실패");
    } finally {
      setLoading(false);
    }
  };

  // stage 바뀌면 1페이지로 다시 로드
  useEffect(() => {
    void load({ resetPage: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // page/pageSize 바뀌면 로드
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  const columns = useMemo(
    () => [
      { title: "팀 명", dataIndex: "team_name", key: "team_name" },
      {
        title: "팀장 명",
        key: "leader",
        render: (_: any, r: ParticipantRow) => r.leader_display_name || r.leader_name || "-",
      },
      { title: "팀장 전화번호", dataIndex: "leader_phone", key: "leader_phone" },
      { title: "팀장 이메일", dataIndex: "leader_email", key: "leader_email" },
      {
        title: "액션",
        key: "action",
        width: 160,
        render: (_: any, row: ParticipantRow) => {
          if (stage === "prelim") {
            return (
              <Popconfirm
                title="본선 진출자로 승격할까요?"
                okText="승격"
                cancelText="취소"
                onConfirm={async () => {
                  try {
                    await apiPromote({ contestId, teamId: row.team_id });
                    message.success("승격 완료");
                    // ✅ 승격 후 자동 refresh: 현재 탭(예선) 새로고침
                    await load();
                  } catch (e: any) {
                    message.error(e?.message || "승격 실패");
                  }
                }}
              >
                <Button type="primary">승격</Button>
              </Popconfirm>
            );
          }

          // 본선 탭에서는 강등 버튼 (API demote가 없으면 이 블럭 삭제/disabled 처리)
          return (
            <Popconfirm
              title="예선 참가자로 강등할까요?"
              okText="강등"
              cancelText="취소"
              onConfirm={async () => {
                try {
                  await apiDemote({ contestId, teamId: row.team_id });
                  message.success("강등 완료");
                  await load();
                } catch (e: any) {
                  message.error(e?.message || "강등 실패");
                }
              }}
            >
              <Button danger>강등</Button>
            </Popconfirm>
          );
        },
      },
    ],
    [contestId, stage, page, pageSize, q] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          〈경진대회 제목〉
        </Typography.Title>
        <Tag color="default">ID: {contestId}</Tag>
      </div>

      <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: 16 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as any)}
          items={[
            {
              key: "overview",
              label: "개요",
              children: (
                <Card style={{ borderRadius: 12 }}>
                  <Typography.Text type="secondary">
                    (TODO) 대회 상세 API 연결해서 slug/title/description/기간 표시
                  </Typography.Text>
                </Card>
              ),
            },
            {
              key: "participants",
              label: "참가자",
              children: (
                <Space direction="vertical" size={12} style={{ width: "100%" }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <Segmented
                      value={stage}
                      onChange={(v) => setStage(v as Stage)}
                      options={[
                        { label: "예선 참가자", value: "prelim" },
                        { label: "본선 진출자", value: "final" },
                      ]}
                    />
                    <div style={{ flex: 1 }} />
                    <Input
                      placeholder="검색"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      onPressEnter={() => void load({ resetPage: true })}
                      style={{ maxWidth: 360 }}
                    />
                    <Button onClick={() => void load({ resetPage: true })}>검색</Button>
                    <Button
                      onClick={async () => {
                        try {
                          await downloadKubeflowBundle({
                            contestId,
                            gpuQuota: 1,
                            useGpu: true,
                            adminOwner: "admin@example.com",
                          });
                          message.success("Kubeflow 설정파일 다운로드 완료");
                        } catch (e: any) {
                          message.error(e?.message || "설정파일 다운로드 실패");
                        }
                      }}
                    >
                      설정 다운로드
                    </Button>
                  </div>

                  <Table
                    rowKey="team_id"
                    loading={loading}
                    columns={columns as any}
                    dataSource={rows}
                    pagination={{
                      current: page,
                      pageSize,
                      total,
                      showSizeChanger: true,
                      onChange: (p, ps) => {
                        setPage(p);
                        setPageSize(ps);
                      },
                    }}
                  />
                </Space>
              ),
            },
            {
              key: "prelim",
              label: "예선",
              children: <PrelimQuizPanel contestId={Number(contestId)} />,
            },
            { key: "final", label: "본선", children: <div style={{ padding: 8 }}>TODO</div> },
          ]}
        />
      </Card>
    </Space>
  );
}