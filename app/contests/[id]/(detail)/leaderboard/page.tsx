"use client";

import { useCallback, useMemo } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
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
import type { LeaderboardEntry } from "@/lib/api/leaderboard.client";
import PrelimLeaderboard from "@/components/contest/prelim/PrelimLeaderboard";
import { useContest } from "@/lib/queries/useContest";
import { PERIOD_UNAVAILABLE_MESSAGE } from "@/lib/contestPhases";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useAuth } from "@/lib/useAuth";
import { useParticipation } from "@/lib/queries/useParticipation";
import { isPeriodError } from "@/lib/api/errors";
import PeriodBlockedState from "@/components/errors/PeriodBlockedState";
import ErrorState from "@/components/errors/ErrorState";
import { rankFinalLeaderboardByScore } from "@/components/contest/finalLeaderboard.utils";

const { Title, Text } = Typography;

type StageTab = "PRELIM" | "FINAL";
type FinalLeaderboardScope = "PUBLIC" | "FINAL";

function formatScore(score?: number | null) {
  if (score === null || score === undefined) return "-";
  return Number(score).toFixed(4);
}

export default function ContestLeaderboardPage() {
  const params = useParams();
  const contestId = Number(params?.id);
  const router = useRouter();
  const searchParams = useSearchParams();

  const stageParam = searchParams.get("stage");
  const stage: StageTab = stageParam === "FINAL" ? "FINAL" : "PRELIM";
  const scopeParam = searchParams.get("scope");
  const scope: FinalLeaderboardScope = scopeParam === "FINAL" ? "FINAL" : "PUBLIC";

  const updateParams = useCallback(
    (next: { stage?: StageTab; scope?: FinalLeaderboardScope }) => {
      const sp = new URLSearchParams(searchParams.toString());
      if (next.stage) sp.set("stage", next.stage);
      if (next.scope) sp.set("scope", next.scope);
      router.replace(`/contests/${contestId}/leaderboard?${sp.toString()}`);
    },
    [contestId, router, searchParams]
  );

  const setStage = useCallback(
    (value: StageTab) => updateParams({ stage: value }),
    [updateParams]
  );
  const setScope = useCallback(
    (value: FinalLeaderboardScope) => updateParams({ scope: value }),
    [updateParams]
  );

  const { data: contest } = useContest(contestId);
  const phases = useContestPhases(contest);
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";
  const { data: participation, isLoading: participationLoading } =
    useParticipation(isAdmin ? undefined : contestId);
  const isFinalist = participation?.participating === true && participation.role === "FINALIST";
  const activeStage: StageTab =
    contest?.hasPreliminary === false && stage === "PRELIM" ? "FINAL" : stage;
  const canViewFinalScores = isAdmin || phases.canViewFinalPrivateLeaderboard;
  const activeScope: FinalLeaderboardScope =
    scope === "FINAL" && !canViewFinalScores ? "PUBLIC" : scope;

  const hasPreliminary = contest?.hasPreliminary !== false;
  const isFinal = activeStage === "FINAL";
  const canFetchFinalLeaderboard =
    isFinal &&
    (isAdmin || isFinalist) &&
    (isAdmin || phases.canViewFinalPublicLeaderboard) &&
    (activeScope === "PUBLIC" || canViewFinalScores);

  const { data, isLoading, isError, error, refetch } = useLeaderboard({
    contestId,
    scope: activeScope,
    enabled: canFetchFinalLeaderboard,
  });
  const higherIsBetter = contest?.higherIsBetter ?? true;
  const rankedItems = useMemo(
    () => rankFinalLeaderboardByScore(data?.items ?? [], activeScope, higherIsBetter),
    [activeScope, data?.items, higherIsBetter]
  );

  const columns: ColumnsType<LeaderboardEntry> = [
    {
      title: "순위",
      dataIndex: "rank",
      key: "rank",
      width: 100,
      align: "center",
      render: (value: number) => value || "-",
    },
    {
      title: "팀명",
      dataIndex: "team_name",
      key: "team_name",
    },
    {
      title: "public score",
      key: "public_score",
      width: 150,
      align: "right",
      render: (_, record) => formatScore(record.public_score ?? record.best_score),
    },
    ...(activeScope === "FINAL"
      ? [
          {
            title: "private score",
            key: "private_score",
            width: 150,
            align: "right" as const,
            render: (_: unknown, record: LeaderboardEntry) => formatScore(record.private_score),
          },
          {
            title: "final score",
            key: "final_score",
            width: 150,
            align: "right" as const,
            render: (_: unknown, record: LeaderboardEntry) =>
              formatScore(record.final_score ?? record.best_score),
          },
        ]
      : []),
  ];

  if (!isAdmin && participationLoading) {
    return <Skeleton active paragraph={{ rows: 6 }} />;
  }

  if (!isAdmin && isFinal && !isFinalist) {
    return (
      <ErrorState
        status="403"
        title="본선 리더보드 접근 권한이 없습니다"
        description="본선 진출자로 등록된 참가자만 본선 리더보드를 확인할 수 있어요."
        primaryHref={`/contests/${contestId}`}
        primaryLabel="대회 개요"
      />
    );
  }

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Card>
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
              <Title level={4} style={{ margin: 0 }}>
                리더보드
              </Title>
              <Text type="secondary">
                {hasPreliminary
                  ? "예선 / 본선 리더보드를 확인할 수 있습니다."
                  : "본선 리더보드를 확인할 수 있습니다."}
              </Text>
            </div>

            {isFinal && <Button onClick={() => refetch()}>새로고침</Button>}
          </div>

          <Tabs
            activeKey={activeStage}
            onChange={(key) => setStage(key as StageTab)}
            items={[
              ...(hasPreliminary
                ? [
                    {
                      key: "PRELIM",
                      label: "예선",
                    },
                  ]
                : []),
              {
                key: "FINAL",
                label: "본선",
                disabled:
                  !isAdmin &&
                  (!isFinalist || !phases.canViewFinalPublicLeaderboard),
              },
            ]}
          />

          {activeStage === "PRELIM" && (
            <PrelimLeaderboard
              contestId={contestId}
              myResultHref={"/contests/" + contestId + "/leaderboard/my-result"}
              myResultDisabled={!isAdmin && !phases.prelimResultPublished}
            />
          )}

          {activeStage === "FINAL" && !isAdmin && !phases.canViewFinalPublicLeaderboard && (
            <Alert
              type="warning"
              showIcon
              message={PERIOD_UNAVAILABLE_MESSAGE}
              description="본선 리더보드는 본선 시작 이후 공개됩니다."
            />
          )}

          {activeStage === "FINAL" &&
            isError &&
            isPeriodError(error) && (
              <PeriodBlockedState
                error={error}
                primaryHref={`/contests/${contestId}`}
              />
            )}

          {activeStage === "FINAL" &&
            (isAdmin || phases.canViewFinalPublicLeaderboard) &&
            !(isError && isPeriodError(error)) && (
            <Card>
              <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                <Segmented
                  value={activeScope}
                  onChange={(value) => setScope(value as FinalLeaderboardScope)}
                  options={[
                    { label: "public", value: "PUBLIC" },
                    {
                      label: "final",
                      value: "FINAL",
                      disabled: !canViewFinalScores,
                    },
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
                ) : rankedItems.length === 0 ? (
                  <Empty description="표시할 본선 리더보드가 없습니다." />
                ) : (
                  <Table<LeaderboardEntry>
                    rowKey={(record) =>
                      `${record.contest_id}-${record.team_id}-${record.final_leaderboard_id ?? record.private_leaderboard_id ?? record.public_leaderboard_id ?? record.leaderboard_id ?? record.rank}`
                    }
                    columns={columns}
                    dataSource={rankedItems}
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
