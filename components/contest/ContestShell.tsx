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
import { ContestRouteGuard } from "@/components/auth/RouteGuards";
import ErrorState from "@/components/errors/ErrorState";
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
  const params = useParams<{ id: string }>();

  const id = Number.parseInt(params.id ?? "", 10);
  const hasValidId = Number.isFinite(id);

  const { data, isLoading, isError, error } = useContest(id);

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
        <ErrorState
          status="404"
          title="대회를 찾을 수 없습니다"
          description="요청하신 대회 주소가 올바르지 않아요."
          primaryHref="/contests"
          primaryLabel="대회 목록"
        />
      </Content>
    );
  }

  if (isError) {
    const status = (error as { status?: number })?.status;

    return (
      <Content style={{ padding: 24 }}>
        <ErrorState
          status={status === 404 ? "404" : "403"}
          title={status === 404 ? "대회를 찾을 수 없습니다" : "대회 정보를 불러올 수 없습니다"}
          description={
            status === 404
              ? "요청하신 대회가 존재하지 않거나 삭제되었어요."
              : "현재 권한으로 이 대회 정보를 확인할 수 없어요."
          }
          primaryHref="/contests"
          primaryLabel="대회 목록"
        />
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
            <ContestRouteGuard contestId={id} pathname={pathname}>
              {children}
            </ContestRouteGuard>
          </Col>
        </Row>
      </Space>
    </Content>
  );
}
