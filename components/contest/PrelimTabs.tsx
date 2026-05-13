"use client";

import { Alert, Card, Tabs } from "antd";
import type { TabsProps } from "antd";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import PrelimGuidePanel from "@/components/contest/prelim/PrelimGuidePanel";
import PrelimQuizTypeSelect from "@/components/contest/prelim/PrelimQuizTypeSelect";
import { useContest } from "@/lib/queries/useContest";
import { PERIOD_UNAVAILABLE_MESSAGE } from "@/lib/contestPhases";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useAuth } from "@/lib/useAuth";

const TAB_KEYS = ["guide", "quiz", "labeling"] as const;
type TabKey = (typeof TAB_KEYS)[number];

function getTab(sp: ReturnType<typeof useSearchParams>): TabKey {
  const t = (sp.get("tab") ?? "quiz") as TabKey;
  return (TAB_KEYS as readonly string[]).includes(t) ? t : "quiz";
}

export default function PrelimTabs() {
  const router = useRouter();
  const sp = useSearchParams();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const contestId = Number(id);
  const { data: contest } = useContest(contestId);
  const phases = useContestPhases(contest);
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";

  const activeKey = getTab(sp);

  const items: TabsProps["items"] = [
    {
      key: "guide",
      label: "예선 안내",
      children: <PrelimGuidePanel />,
    },
    {
      key: "quiz",
      label: "퀴즈",
      children: (
        <PrelimQuizTypeSelect
          contestId={id}
          disabled={!isAdmin && !phases.canSubmitPrelimQuiz}
          disabledMessage={
            phases.prelimEnded
              ? "예선 제출 기간이 종료되었습니다."
              : PERIOD_UNAVAILABLE_MESSAGE
          }
        />
      ),
    },
    {
      key: "labeling",
      label: "레이블링",
      children: (
        <Card variant="borderless">
          레이블링 페이지/툴 연결 영역
        </Card>
      ),
    },
  ];

  return (
    <Card style={{ height: "100%" }} styles={{ body: { padding: 0 } }}>
      {!isAdmin && phases.prelimEnded && (
        <Alert
          type="warning"
          showIcon
          message="예선 제출 기간이 종료되었습니다."
          style={{ margin: 16, marginBottom: 0 }}
        />
      )}
      <Tabs
        activeKey={activeKey}
        items={items}
        tabBarStyle={{ paddingLeft: 16, paddingRight: 16, marginBottom: 0 }}
        onChange={(key) => {
          router.replace(`/contests/${id}/prelim?tab=${key}`);
        }}
      />
    </Card>
  );
}
