"use client";

import { Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { PrelimLeaderboardMergedRow } from "@/lib/api/prelimLeaderboard.client";
import {
  formatDuration,
  formatScore,
  formatSubmittedAt,
} from "./prelimLeaderboard.utils";

interface Props {
  items: PrelimLeaderboardMergedRow[];
  myTeamId?: number | null;
}

export default function PrelimLeaderboardTable({
  items,
  myTeamId,
}: Props) {
  const columns: ColumnsType<PrelimLeaderboardMergedRow> = [
    {
      title: "순위",
      dataIndex: "rank",
      key: "rank",
      width: 90,
      align: "center",
      render: (value: number) => {
        if (value === 1) return <Tag color="gold">1</Tag>;
        if (value === 2) return <Tag>2</Tag>;
        if (value === 3) return <Tag color="orange">3</Tag>;
        return value;
      },
    },
    {
      title: "팀명",
      dataIndex: "team_name",
      key: "team_name",
      width: 180,
    },
    {
      title: "AI 퀴즈 점수",
      dataIndex: "ai_score",
      key: "ai_score",
      width: 120,
      align: "center",
      render: (value: number) => formatScore(value),
    },
    {
      title: "우주 퀴즈 점수",
      dataIndex: "space_score",
      key: "space_score",
      width: 120,
      align: "center",
      render: (value: number) => formatScore(value),
    },
    {
      title: "레이블링 점수",
      dataIndex: "labeling_score",
      key: "labeling_score",
      width: 130,
      align: "center",
      render: (value: number) => formatScore(value),
    },
    {
      title: "총점",
      dataIndex: "total_score",
      key: "total_score",
      width: 100,
      align: "center",
      render: (value: number) => <strong>{formatScore(value)}</strong>,
    },
    {
      title: "소요 시간",
      dataIndex: "duration_seconds",
      key: "duration_seconds",
      width: 140,
      align: "center",
      render: (value: number) => formatDuration(value),
    },
    {
      title: "제출 시간",
      dataIndex: "submitted_at",
      key: "submitted_at",
      width: 220,
      render: (value: string | null) => formatSubmittedAt(value),
    },
  ];

  return (
    <Table<PrelimLeaderboardMergedRow>
      rowKey={(record) => `${record.team_id}-${record.rank}`}
      columns={columns}
      dataSource={items}
      pagination={false}
      scroll={{ x: 1080 }}
      rowClassName={(record) =>
        record.team_id === myTeamId ? "prelim-my-team-row" : ""
      }
    />
  );
}