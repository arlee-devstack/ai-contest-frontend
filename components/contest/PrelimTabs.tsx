"use client";

import { Card, Tabs } from "antd";
import type { TabsProps } from "antd";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import PrelimGuidePanel from "@/components/contest/prelim/PrelimGuidePanel";
import PrelimQuizTypeSelect from "@/components/contest/prelim/PrelimQuizTypeSelect";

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
      children: <PrelimQuizTypeSelect contestId={id} />,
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