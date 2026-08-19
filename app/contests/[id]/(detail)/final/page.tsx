"use client";

import React from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Card, Space, Spin, Tabs } from "antd";
import { useParticipation } from "@/lib/queries/useParticipation";
import { useContest } from "@/lib/queries/useContest";
import { useSubmissionHistory } from "@/lib/queries/useSubmissionHistory";
import { useDailySubmissionLimit } from "@/lib/queries/useDailySubmissionLimit";
import FinalHeaderCard from "@/components/contest/final/FinalHeaderCard";
import FinalGuideTab from "@/components/contest/final/FinalGuideTab";
import FinalPipelineTab from "@/components/contest/final/FinalPipelineTab";
import FinalNotebookTab from "@/components/contest/final/FinalNotebookTab";
import FinalSubmitTab from "@/components/contest/final/FinalSubmitTab";
import {
  countTodaySubmissions,
  hasActiveSubmission,
} from "@/components/contest/final/utils";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useAuth } from "@/lib/useAuth";

const KUBEFLOW_BASE_URL = process.env.NEXT_PUBLIC_KUBEFLOW_BASE_URL ?? "";

type FinalTab = "guide" | "pipeline" | "notebook" | "submit";
const FINAL_TABS: FinalTab[] = ["guide", "pipeline", "notebook", "submit"];

function getFinalTab(value: string | null): FinalTab {
  return FINAL_TABS.includes(value as FinalTab) ? (value as FinalTab) : "guide";
}

export default function FinalPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const contestId = Number(params?.id);
  const { data: contest } = useContest(contestId);
  const phases = useContestPhases(contest);
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";
  const dailyLimit = contest?.submissionLimitCount ?? 5;
  const resetTime = contest?.submissionLimitResetTime ?? "00:00:00";

  const activeTab = getFinalTab(searchParams.get("tab"));
  const handleTabChange = (tab: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("tab", tab);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const { data: participation, isLoading: participationLoading } =
    useParticipation(contestId);

  const [enableSubmissionPolling, setEnableSubmissionPolling] =
    React.useState<boolean>(false);

  const {
    data: submissionHistory = [],
    isFetching: submissionHistoryFetching,
    refetch: refetchSubmissionHistory,
  } = useSubmissionHistory(
    contestId,
    participation?.team_id ?? undefined,
    enableSubmissionPolling
  );

  const todayCount = countTodaySubmissions(submissionHistory);
  const activeSubmissionExists = hasActiveSubmission(submissionHistory);

  const { data: dailyLimitStatus, refetch: refetchDailyLimit } =
    useDailySubmissionLimit(contestId, participation?.team_id ?? undefined);

  React.useEffect(() => {
    setEnableSubmissionPolling(activeSubmissionExists);
  }, [activeSubmissionExists]);

  const latestScore =
    submissionHistory.find((item) => item.public_score != null)?.public_score ?? null;

  if (participationLoading) {
    return (
      <div style={{ padding: 24 }}>
        <Spin />
      </div>
    );
  }

  const visibleActiveTab =
    activeTab === "pipeline" && contest?.usesKubeflow === false ? "guide" : activeTab;

  return (
    <Space orientation="vertical" size="large" style={{ width: "100%" }}>
      <FinalHeaderCard />

      <Card>
        <Tabs
          key={contest?.usesKubeflow ? "with-kubeflow" : "without-kubeflow"}
          activeKey={visibleActiveTab}
          onChange={handleTabChange}
          items={[
            {
              key: "guide",
              label: "본선 안내",
              children: (
                <FinalGuideTab
                  dailyLimit={dailyLimit}
                  resetTime={resetTime}
                  rulesHtml={contest?.finalRules}
                />
              ),
            },
            ...(contest?.usesKubeflow ? [{
              key: "pipeline",
              label: "파이프라인",
              children: (
                <FinalPipelineTab
                  kubeflowBaseUrl={KUBEFLOW_BASE_URL}
                  sampleFileUrl={contest.kubeflowSampleFileUrl}
                  sampleFilename={contest.kubeflowSampleFilename}
                  disabled={!isAdmin && !phases.canUseFinalWorkspace}
                  disabledMessage="본선 제출 기간이 종료되었습니다."
                />
              ),
            }] : []),
            {
              key: "notebook",
              label: "노트북",
              children: (
                <FinalNotebookTab
                  contestSlug={contest?.slug}
                  participation={participation}
                  disabled={!isAdmin && !phases.canUseFinalWorkspace}
                  disabledMessage="본선 제출 기간이 종료되었습니다."
                />
              ),
            },
            {
              key: "submit",
              label: "제출",
              children: (
                <FinalSubmitTab
                  contestId={contestId}
                  participation={participation}
                  submissionHistory={submissionHistory}
                  submissionHistoryFetching={submissionHistoryFetching}
                  refetchSubmissionHistory={async () => {
                    await Promise.all([refetchSubmissionHistory(), refetchDailyLimit()]);
                  }}
                  todayCount={dailyLimitStatus?.used_count ?? todayCount}
                  latestScore={latestScore}
                  activeSubmissionExists={activeSubmissionExists}
                  dailyLimit={dailyLimitStatus?.effective_limit ?? dailyLimit}
                  baseDailyLimit={dailyLimitStatus?.base_limit ?? dailyLimit}
                  bonusCount={dailyLimitStatus?.bonus_count ?? 0}
                  resetTime={resetTime}
                  disabled={!isAdmin && !phases.canUseFinalWorkspace}
                  disabledMessage="본선 제출 기간이 종료되었습니다."
                />
              ),
            },
          ]}
        />
      </Card>
    </Space>
  );
}
