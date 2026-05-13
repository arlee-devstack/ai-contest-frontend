"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Empty,
  Segmented,
  Space,
  Table,
  Tabs,
  Typography,
  Skeleton,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useLeaderboard } from "@/lib/queries/useLeaderboard";
import type {
  LeaderboardEntry,
  LeaderboardScope,
} from "@/lib/api/leaderboard.client";
import PrelimLeaderboard from "@/components/contest/prelim/PrelimLeaderboard";

const { Title, Text } = Typography;

type StageTab = "PRELIM" | "FINAL";

function formatScore(score?: number | null) {
  if (score === null || score === undefined) return "-";
  return Number(score).toFixed(4);
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString();
}

export default function ContestLeaderboardPage() {
  const params = useParams();
  const contestId = Number(params?.id);

  const [stage, setStage] = useState<StageTab>("PRELIM");
  const [scope, setScope] = useState<LeaderboardScope>("PUBLIC");

  const isFinal = stage === "FINAL";

  const { data, isLoading, isError, error, refetch } = useLeaderboard({
    contestId,
    scope,
    enabled: isFinal,
  });

  const columns: ColumnsType<LeaderboardEntry> = [
    {
      title: "순위",
      dataIndex: "rank",
      key: "rank",
      width: 100,
      align: "center",
    },
    {
      title: "팀명",
      dataIndex: "team_name",
      key: "team_name",
    },
    {
      title: "점수",
      dataIndex: "best_score",
      key: "best_score",
      width: 160,
      align: "right",
      render: (value: number | null) => formatScore(value),
    },
    {
      title: "제출 시간",
      dataIndex: "updated_at",
      key: "updated_at",
      width: 220,
      render: (value: string) => formatDate(value),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card>
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <Title level={4} style={{ margin: 0 }}>
                리더보드
              </Title>
              <Text type="secondary">
                예선 / 본선 리더보드를 확인할 수 있습니다.
              </Text>
            </div>

            {isFinal && <Button onClick={() => refetch()}>새로고침</Button>}
          </div>

          <Tabs
            activeKey={stage}
            onChange={(key) => setStage(key as StageTab)}
            items={[
              { key: "PRELIM", label: "예선" },
              { key: "FINAL", label: "본선" },
            ]}
          />

          {stage === "PRELIM" && <PrelimLeaderboard contestId={contestId} />}

          {stage === "FINAL" && (
            <Card>
              <Space direction="vertical" size={16} style={{ width: "100%" }}>
                <Segmented
                  value={scope}
                  onChange={(value) => setScope(value as LeaderboardScope)}
                  options={[
                    { label: "Public", value: "PUBLIC" },
                    { label: "Private", value: "PRIVATE" },
                  ]}
                />

                {isLoading ? (
                  <Skeleton active paragraph={{ rows: 6 }} />
                ) : isError ? (
                  <Alert
                    type="error"
                    showIcon
                    message="본선 리더보드를 불러오지 못했습니다."
                    description={
                      (error as Error)?.message ?? "잠시 후 다시 시도해주세요."
                    }
                  />
                ) : !data || data.items.length === 0 ? (
                  <Empty description="표시할 본선 리더보드가 없습니다." />
                ) : (
                  <Table<LeaderboardEntry>
                    rowKey={(record) =>
                      `${record.contest_id}-${record.team_id}-${record.leaderboard_id}`
                    }
                    columns={columns}
                    dataSource={data.items}
                    pagination={false}
                  />
                )}
              </Space>
            </Card>
          )}
        </Space>
      </Card>
    </Space>
  );
}