"use client";

import { Alert, Button, Card, Empty, Skeleton, Space, Typography } from "antd";
import Link from "next/link";
import { useMemo } from "react";
import { usePrelimLeaderboard } from "@/lib/queries/usePrelimLeaderboard";
import type { PrelimLeaderboardResponse } from "@/lib/api/prelimLeaderboard.client";
import PrelimLeaderboardTable from "./PrelimLeaderboardTable";
import PrelimMyTeamCard from "./PrelimMyTeamCard";
import {
  applyScoreTiedRanks,
  mergePrelimLeaderboards,
} from "./prelimLeaderboard.utils";

const { Title, Text } = Typography;

interface Props {
  contestId: number;
  showMyTeam?: boolean;
  myResultHref?: string;
  myResultDisabled?: boolean;
}

function normalizeLeaderboardData(
  data?: Partial<PrelimLeaderboardResponse> | null
): PrelimLeaderboardResponse | null {
  if (!data) return null;

  const hasPreliminaryLabeling =
    data.has_preliminary_labeling ?? Boolean(data.leaderboards?.LABELING);

  return applyScoreTiedRanks({
    contest_id: Number(data.contest_id ?? 0),
    has_preliminary_labeling: hasPreliminaryLabeling,
    leaderboards: {
      AI: data.leaderboards?.AI ?? [],
      SPACE: data.leaderboards?.SPACE ?? [],
      ...(hasPreliminaryLabeling ? { LABELING: data.leaderboards?.LABELING ?? [] } : {}),
      TOTAL: data.leaderboards?.TOTAL ?? [],
    },
    my_team: data.my_team ?? null,
  });
}

export default function PrelimLeaderboard({
  contestId,
  showMyTeam = true,
  myResultHref,
  myResultDisabled = false,
}: Props) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    usePrelimLeaderboard(contestId);

  const normalizedData = useMemo(() => normalizeLeaderboardData(data), [data]);

  const mergedRows = useMemo(() => {
    return mergePrelimLeaderboards(normalizedData);
  }, [normalizedData]);

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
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
          <Title level={5} style={{ margin: 0 }}>
            리더보드
          </Title>
          <Text type="secondary">
            {normalizedData?.has_preliminary_labeling
              ? "총점 기준 순위와 퀴즈/라벨링 점수를 한 번에 확인할 수 있습니다."
              : "총점 기준 순위와 퀴즈 점수를 한 번에 확인할 수 있습니다."}
          </Text>
        </div>

        <Space wrap>
          {myResultHref && !myResultDisabled && (
            <Link href={myResultHref}>
              <Button>내 제출 결과 보기</Button>
            </Link>
          )}

          {myResultHref && myResultDisabled && (
            <Button disabled>내 제출 결과 보기</Button>
          )}

          <Button onClick={() => refetch()} loading={isFetching}>
            새로고침
          </Button>
        </Space>
      </div>

      {isLoading ? (
        <Card>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      ) : isError ? (
        <Alert
          type="error"
          showIcon
          message="예선 리더보드를 불러오지 못했습니다."
          description={(error as Error)?.message ?? "잠시 후 다시 시도해주세요."}
        />
      ) : !normalizedData ? (
        <Card>
          <Empty description="예선 리더보드 데이터가 없습니다." />
        </Card>
      ) : (
        <>
          {showMyTeam && (
            <PrelimMyTeamCard
              myTeam={normalizedData.my_team}
              hasPreliminaryLabeling={normalizedData.has_preliminary_labeling}
            />
          )}

          {mergedRows.length === 0 ? (
            <Empty description="표시할 리더보드가 없습니다." />
          ) : (
            <PrelimLeaderboardTable
              items={mergedRows}
              myTeamId={normalizedData.my_team?.team_id ?? null}
              hasPreliminaryLabeling={normalizedData.has_preliminary_labeling}
            />
          )}
        </>
      )}

      <style jsx global>{`
        .prelim-my-team-row > td {
          background: #e6f4ff !important;
          font-weight: 600;
        }
      `}</style>
    </Space>
  );
}
