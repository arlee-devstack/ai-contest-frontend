"use client";

import { Card, Tabs, Button, Row, Typography } from "antd";
import type { TabsProps } from "antd";
import { useRouter, useSearchParams, useParams } from "next/navigation";

const { Title, Paragraph } = Typography;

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
      children: (
        <Card variant="borderless">
          <Title level={4} style={{ marginTop: 0 }}>예선 안내</Title>
          <Paragraph style={{ marginBottom: 0 }}>
            여기에 예선 규칙/기간/제출 방식 안내를 붙일 예정.
          </Paragraph>
        </Card>
      ),
    },
    {
      key: "quiz",
      label: "퀴즈",
      children: (
        <Card variant="borderless">
          <Row justify="center" align="middle" style={{ minHeight: 220 }}>
            <Button type="primary" size="large">퀴즈 풀기</Button>
          </Row>
        </Card>
      ),
    },
    {
      key: "labeling",
      label: "레이블링",
      children: (
        <Card variant="borderless">
          <Title level={4} style={{ marginTop: 0 }}>레이블링</Title>
          <Paragraph style={{ marginBottom: 0 }}>
            레이블링 페이지/툴 연결 영역.
          </Paragraph>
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
          // ✅ 탭 변경 시 URL 업데이트 (새로고침해도 유지)
          router.replace(`/contests/${id}/prelim?tab=${key}`);
        }}
      />
    </Card>
  );
}