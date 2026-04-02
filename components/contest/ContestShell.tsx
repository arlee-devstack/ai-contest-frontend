"use client";

import {
  Layout,
  Card,
  Row,
  Col,
  Typography,
  Space,
  Menu,
  Skeleton,
} from "antd";
import type { MenuProps } from "antd";
import {
  ClockCircleOutlined,
  TrophyOutlined,
  OrderedListOutlined,
  BarChartOutlined,
  FormOutlined,
} from "@ant-design/icons";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useContest } from "@/lib/queries/useContest";
import { useMemo } from "react";

const { Content } = Layout;
const { Title, Text, Paragraph } = Typography;

function calcDday(endAt?: string) {
  if (!endAt) return { label: "D-day", value: "-" };
  const end = new Date(endAt).getTime();
  const now = Date.now();
  const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  if (diff > 0) return { label: "D-day", value: `D-${diff}` };
  if (diff === 0) return { label: "D-day", value: "D-0" };
  return { label: "D-day", value: `D+${Math.abs(diff)}` };
}

export default function ContestShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();

  const rawId = (params as any)?.id;
  const id = Number.parseInt(Array.isArray(rawId) ? rawId[0] : (rawId ?? ""), 10);
  const hasValidId = Number.isFinite(id);

  const { data, isLoading } = useContest(id);

  const selectedKey =
    pathname.includes("/apply")
      ? "apply"
      : pathname.includes("/final")
      ? "final"
      : pathname.includes("/leaderboard")
      ? "leaderboard"
      : "prelim";

  const isApplyPage = pathname.includes("/apply");
  const isParticipantPage =
    pathname.includes("/prelim") ||
    pathname.includes("/final") ||
    pathname.includes("/leaderboard");

  const menuItems: MenuProps["items"] = useMemo(() => {
    const applyItem = [
      { key: "apply", icon: <FormOutlined />, label: "참가 신청" },
    ];

    const participantItems = [
      { key: "prelim", icon: <OrderedListOutlined />, label: "예선" },
      { key: "final", icon: <TrophyOutlined />, label: "본선" },
      { key: "leaderboard", icon: <BarChartOutlined />, label: "리더보드" },
    ];

    if (isApplyPage) return applyItem;
    if (isParticipantPage) return participantItems;

    return applyItem;
  }, [isApplyPage, isParticipantPage]);

  const dday = calcDday(data?.endAt);

  if (!hasValidId) {
    return (
      <Content style={{ padding: 24 }}>
        <Card>
          <Skeleton active />
        </Card>
      </Content>
    );
  }

  return (
    <Content style={{ padding: 24 }}>
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        <Card>
          {isLoading ? (
            <Skeleton active title paragraph={false} />
          ) : (
            <Row justify="space-between" align="middle">
              <Space>
                <ClockCircleOutlined />
                <Text strong>{dday.label}</Text>
                <Text type="secondary">{dday.value}</Text>
              </Space>

              <Title level={3} style={{ margin: 0 }}>
                {data?.bannerText ?? data?.title ?? "Banner"}
              </Title>

              <div />
            </Row>
          )}
        </Card>

        <Card>
          {isLoading ? (
            <Skeleton active title={false} paragraph={{ rows: 2 }} />
          ) : (
            <>
              <Title level={4} style={{ marginTop: 0, marginBottom: 8 }}>
                설명
              </Title>
              <Paragraph style={{ marginBottom: 0 }} type="secondary">
                {data?.description ?? "여기에 대회/예선 소개 텍스트가 들어갑니다."}
              </Paragraph>
            </>
          )}
        </Card>

        <Row gutter={16} align="stretch">
          <Col xs={24} md={6} lg={5}>
            <Card style={{ height: "100%" }}>
              <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                items={menuItems}
                onClick={(e) => {
                  const key = e.key;
                  if (key === "apply") router.push(`/contests/${id}/apply`);
                  if (key === "prelim") router.push(`/contests/${id}/prelim?tab=quiz`);
                  if (key === "final") router.push(`/contests/${id}/final`);
                  if (key === "leaderboard") router.push(`/contests/${id}/leaderboard`);
                }}
              />
            </Card>
          </Col>

          <Col xs={24} md={18} lg={19}>
            {children}
          </Col>
        </Row>
      </Space>
    </Content>
  );
}