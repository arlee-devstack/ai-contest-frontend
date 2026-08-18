"use client";

import {
  Alert,
  Button,
  Descriptions,
  Drawer,
  Empty,
  Input,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetchClient } from "@/lib/api/apiFetch.client";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

type AdminFinalSubmissionItem = {
  submission_id: number;
  contest_id: number;
  team_id: number;
  user_id?: number | null;
  user_name?: string | null;
  user_email?: string | null;
  status: string;
  submitted_at: string;
  scoring_started_at?: string | null;
  scoring_finished_at?: string | null;
  error_message?: string | null;
  filename: string;
  storage_path: string;
  submission_bundle_prefix?: string | null;
  primary_submission_file_key?: string | null;
  submitted_files_json?: Record<string, unknown> | null;
  public_score?: number | null;
  private_score?: number | null;
  final_score?: number | null;
  public_score_details_json?: string | null;
  private_score_details_json?: string | null;
  final_score_details_json?: string | null;
  public_score_created_at?: string | null;
  private_score_created_at?: string | null;
  final_score_created_at?: string | null;
};

type AdminFinalTeamSubmissionStatus = {
  team_id: number;
  team_name: string;
  stage: string;
  member_count: number;
  leader_name?: string | null;
  leader_email?: string | null;
  submission_count: number;
  latest_submission?: AdminFinalSubmissionItem | null;
  best_public_score?: number | null;
  best_public_submission_id?: number | null;
  best_private_score?: number | null;
  best_private_submission_id?: number | null;
  best_final_score?: number | null;
  best_final_submission_id?: number | null;
  last_scored_at?: string | null;
};

type AdminFinalTeamSubmissions = {
  team_id: number;
  team_name: string;
  submissions: AdminFinalSubmissionItem[];
};

type Props = {
  contestId: number;
  higherIsBetter?: boolean;
};

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR");
}

function formatScore(value?: number | null) {
  if (value == null) return "-";
  return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

function compareNullableScore(
  a?: number | null,
  b?: number | null,
  higherIsBetter = true
) {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  return higherIsBetter ? a - b : b - a;
}

function statusTag(status: string) {
  const normalized = status.toUpperCase();
  const color =
    normalized === "SCORED" || normalized === "COMPLETED"
      ? "green"
      : normalized === "FAILED" || normalized === "ERROR"
        ? "red"
        : normalized === "SCORING" || normalized === "RUNNING"
          ? "blue"
          : "default";

  return <Tag color={color}>{status}</Tag>;
}

function prettyJson(value?: Record<string, unknown> | string | null) {
  if (!value) return "-";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
}

async function getFinalSubmissionTeams(contestId: number) {
  const payload = await apiFetchClient<unknown>(
    `/api/proxy/admin/contests/${contestId}/final-submissions/teams`,
    { method: "GET" }
  );

  if (Array.isArray(payload)) {
    return payload as AdminFinalTeamSubmissionStatus[];
  }
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const items = record.items ?? record.teams ?? record.data;
    if (Array.isArray(items)) {
      return items as AdminFinalTeamSubmissionStatus[];
    }
  }
  throw new Error("본선 제출 팀 목록 응답 형식이 올바르지 않습니다.");
}

async function getTeamFinalSubmissions(contestId: number, teamId: number) {
  return apiFetchClient<AdminFinalTeamSubmissions>(
    `/api/proxy/admin/contests/${contestId}/teams/${teamId}/final-submissions`,
    { method: "GET" }
  );
}

export default function AdminFinalSubmissionsPanel({
  contestId,
  higherIsBetter = true,
}: Props) {
  const teamPagination = useUrlPagination({
    pageParam: "finalTeamPage",
    pageSizeParam: "finalTeamPageSize",
  });
  const historyPagination = useUrlPagination({
    pageParam: "finalHistoryPage",
    pageSizeParam: "finalHistoryPageSize",
  });
  const [rows, setRows] = useState<AdminFinalTeamSubmissionStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<AdminFinalTeamSubmissionStatus | null>(null);
  const [teamSubmissions, setTeamSubmissions] = useState<AdminFinalTeamSubmissions | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadTeams = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await getFinalSubmissionTeams(contestId));
    } catch (error) {
      message.error(error instanceof Error ? error.message : "본선 제출 현황을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [contestId]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const filteredRows = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    if (!keyword) return rows;

    return rows.filter((row) =>
      [row.team_name, row.leader_name, row.leader_email]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword))
    );
  }, [q, rows]);

  const submittedTeamCount = useMemo(
    () => rows.filter((row) => row.submission_count > 0).length,
    [rows]
  );
  const scoredTeamCount = useMemo(
    () => rows.filter((row) => row.last_scored_at || row.best_public_score != null || row.best_private_score != null || row.best_final_score != null).length,
    [rows]
  );
  const totalSubmissionCount = useMemo(
    () => rows.reduce((sum, row) => sum + row.submission_count, 0),
    [rows]
  );

  const openTeamHistory = async (row: AdminFinalTeamSubmissionStatus) => {
    setSelectedTeam(row);
    setTeamSubmissions(null);
    setHistoryLoading(true);
    try {
      setTeamSubmissions(await getTeamFinalSubmissions(contestId, row.team_id));
    } catch (error) {
      message.error(error instanceof Error ? error.message : "팀 제출 이력을 불러오지 못했습니다.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const columns: ColumnsType<AdminFinalTeamSubmissionStatus> = [
    {
      title: "팀",
      key: "team",
      width: 200,
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Typography.Link
            strong
            onClick={(event) => {
              event.stopPropagation();
              void openTeamHistory(row);
            }}
          >
            {row.team_name}
          </Typography.Link>
          <Typography.Text type="secondary">
            #{row.team_id} · {row.member_count}명 · {row.stage}
          </Typography.Text>
        </Space>
      ),
    },
    { title: "제출 수", dataIndex: "submission_count", width: 100 },
    {
      title: "최근 제출",
      key: "latest",
      width: 170,
      render: (_, row) => row.latest_submission ? (
        <Space orientation="vertical" size={0}>
          {statusTag(row.latest_submission.status)}
          <Typography.Text type="secondary">
            {formatDateTime(row.latest_submission.submitted_at)}
          </Typography.Text>
        </Space>
      ) : <Typography.Text type="secondary">미제출</Typography.Text>,
    },
    {
      title: "최고 Public",
      key: "bestPublic",
      width: 120,
      defaultSortOrder: "descend",
      sorter: (a, b) => compareNullableScore(a.best_public_score, b.best_public_score, higherIsBetter),
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Typography.Text strong>{formatScore(row.best_public_score)}</Typography.Text>
          {row.best_public_submission_id ? (
            <Typography.Text type="secondary">#{row.best_public_submission_id}</Typography.Text>
          ) : null}
        </Space>
      ),
    },
    {
      title: "최고 Private",
      key: "bestPrivate",
      width: 120,
      sorter: (a, b) => compareNullableScore(a.best_private_score, b.best_private_score, higherIsBetter),
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Typography.Text strong>{formatScore(row.best_private_score)}</Typography.Text>
          {row.best_private_submission_id ? (
            <Typography.Text type="secondary">#{row.best_private_submission_id}</Typography.Text>
          ) : null}
        </Space>
      ),
    },
    {
      title: "최고 Final",
      key: "bestFinal",
      width: 120,
      sorter: (a, b) => compareNullableScore(a.best_final_score, b.best_final_score, higherIsBetter),
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Typography.Text strong>{formatScore(row.best_final_score)}</Typography.Text>
          {row.best_final_submission_id ? (
            <Typography.Text type="secondary">#{row.best_final_submission_id}</Typography.Text>
          ) : null}
        </Space>
      ),
    },
    { title: "최근 채점", dataIndex: "last_scored_at", width: 170, render: formatDateTime },
  ];

  const submissionColumns: ColumnsType<AdminFinalSubmissionItem> = [
    { title: "ID", dataIndex: "submission_id", width: 90, render: (value: number) => `#${value}` },
    {
      title: "제출자",
      key: "user",
      width: 220,
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Typography.Text>{row.user_name || "-"}</Typography.Text>
          <Typography.Text type="secondary">{row.user_email || "-"}</Typography.Text>
        </Space>
      ),
    },
    { title: "상태", dataIndex: "status", width: 120, render: statusTag },
    { title: "제출 시각", dataIndex: "submitted_at", width: 190, render: formatDateTime },
    { title: "Public", dataIndex: "public_score", width: 110, render: formatScore },
    { title: "Private", dataIndex: "private_score", width: 110, render: formatScore },
    { title: "Final", dataIndex: "final_score", width: 110, render: formatScore },
    { title: "파일명", dataIndex: "filename", width: 220 },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start" }}>
        <div>
          <Typography.Title level={4} style={{ margin: 0 }}>
            본선 제출 현황
          </Typography.Title>
          <Typography.Text type="secondary">
            본선 진출팀의 제출 여부, 최근 제출, 최고 점수를 확인할 수 있습니다.
          </Typography.Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => void loadTeams()} loading={loading}>
          새로고침
        </Button>
      </div>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        }}
      >
        <CardlessStatistic title="전체 팀" value={rows.length} />
        <CardlessStatistic title="제출 팀" value={submittedTeamCount} />
        <CardlessStatistic title="총 제출" value={totalSubmissionCount} />
        <CardlessStatistic title="채점 완료 팀" value={scoredTeamCount} />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Input
          prefix={<SearchOutlined />}
          placeholder="팀명, 팀장, 이메일 검색"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          style={{ maxWidth: 360 }}
        />
      </div>

      <Table
        rowKey="team_id"
        loading={loading}
        columns={columns}
        dataSource={filteredRows}
        pagination={{
          current: teamPagination.page,
          pageSize: teamPagination.pageSize,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50],
          onChange: teamPagination.setPagination,
        }}
        onRow={(record) => ({
          style: { cursor: "pointer" },
          onClick: () => void openTeamHistory(record),
        })}
      />

      <Drawer
        title={selectedTeam ? `${selectedTeam.team_name} 본선 제출 이력` : "본선 제출 이력"}
        open={!!selectedTeam}
        onClose={() => {
          setSelectedTeam(null);
          setTeamSubmissions(null);
        }}
        width={980}
      >
        {selectedTeam ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="팀명">{selectedTeam.team_name}</Descriptions.Item>
              <Descriptions.Item label="팀장">{selectedTeam.leader_name || "-"}</Descriptions.Item>
              <Descriptions.Item label="제출 수">{selectedTeam.submission_count}</Descriptions.Item>
              <Descriptions.Item label="최근 채점">{formatDateTime(selectedTeam.last_scored_at)}</Descriptions.Item>
              <Descriptions.Item label="최고 Public">{formatScore(selectedTeam.best_public_score)}</Descriptions.Item>
              <Descriptions.Item label="최고 Private">{formatScore(selectedTeam.best_private_score)}</Descriptions.Item>
              <Descriptions.Item label="최고 Final">{formatScore(selectedTeam.best_final_score)}</Descriptions.Item>
            </Descriptions>

            {selectedTeam.submission_count === 0 ? (
              <Empty description="본선 제출 이력이 없습니다." />
            ) : (
              <Table
                rowKey="submission_id"
                loading={historyLoading}
                columns={submissionColumns}
                dataSource={teamSubmissions?.submissions ?? []}
                pagination={{
                  current: historyPagination.page,
                  pageSize: historyPagination.pageSize,
                  showSizeChanger: true,
                  pageSizeOptions: [10, 20, 50],
                  onChange: historyPagination.setPagination,
                }}
                scroll={{ x: 1080 }}
                expandable={{
                  expandedRowRender: (submission) => (
                    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                      {submission.error_message ? (
                        <Alert type="error" showIcon message="채점 오류" description={submission.error_message} />
                      ) : null}
                      <Descriptions column={2} size="small" bordered>
                        <Descriptions.Item label="채점 시작">
                          {formatDateTime(submission.scoring_started_at)}
                        </Descriptions.Item>
                        <Descriptions.Item label="채점 종료">
                          {formatDateTime(submission.scoring_finished_at)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Public 점수 생성">
                          {formatDateTime(submission.public_score_created_at)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Private 점수 생성">
                          {formatDateTime(submission.private_score_created_at)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Final 점수 생성">
                          {formatDateTime(submission.final_score_created_at)}
                        </Descriptions.Item>
                        <Descriptions.Item label="대표 파일 키" span={2}>
                          {submission.primary_submission_file_key || "-"}
                        </Descriptions.Item>
                        <Descriptions.Item label="Bundle Prefix" span={2}>
                          {submission.submission_bundle_prefix || "-"}
                        </Descriptions.Item>
                        <Descriptions.Item label="Storage Path" span={2}>
                          {submission.storage_path || "-"}
                        </Descriptions.Item>

                      </Descriptions>
                      <Typography.Text strong>제출 파일</Typography.Text>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                        {prettyJson(submission.submitted_files_json)}
                      </pre>

                      <Typography.Text strong>Public Score Details</Typography.Text>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                        {prettyJson(submission.public_score_details_json)}
                      </pre>

                      <Typography.Text strong>Private Score Details</Typography.Text>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                        {prettyJson(submission.private_score_details_json)}
                      </pre>

                      <Typography.Text strong>Final Score Details</Typography.Text>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                        {prettyJson(submission.final_score_details_json)}
                      </pre>
                    </Space>
                  ),
                }}
              />
            )}
          </Space>
        ) : null}
      </Drawer>
    </Space>
  );
}

function CardlessStatistic({ title, value }: { title: string; value: number }) {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 16,
        background: "#fff",
      }}
    >
      <Statistic title={title} value={value} />
    </div>
  );
}
