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
  Button,
  Tooltip,
  Image,
} from "antd";
import type { MenuProps } from "antd";
import {
  ClockCircleOutlined,
  TrophyOutlined,
  OrderedListOutlined,
  NotificationOutlined,
  MessageOutlined,
  InfoCircleOutlined,
  BarChartOutlined,
} from "@ant-design/icons";
import { useParams, usePathname, useRouter } from "next/navigation";
import { ContestRouteGuard } from "@/components/auth/RouteGuards";
import ErrorState from "@/components/errors/ErrorState";
import { useContest } from "@/lib/queries/useContest";
import { useParticipation } from "@/lib/queries/useParticipation";
import { useAuth } from "@/lib/useAuth";
import { PERIOD_UNAVAILABLE_MESSAGE } from "@/lib/contestPhases";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useCallback, useMemo, useState } from "react";

const { Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const spaceBackground = `
  radial-gradient(circle at 14% 18%, rgba(198, 163, 0, 0.9) 0 2px, transparent 3px),
  radial-gradient(circle at 78% 24%, rgba(95, 189, 235, 0.75) 0 2px, transparent 3px),
  radial-gradient(circle at 88% 72%, rgba(198, 163, 0, 0.7) 0 2px, transparent 3px),
  radial-gradient(circle at 28% 76%, rgba(19, 135, 200, 0.65) 0 2px, transparent 3px),
  radial-gradient(circle at 70% 66%, rgba(255, 255, 255, 0.6) 0 1px, transparent 2px),
  radial-gradient(ellipse at 72% 18%, rgba(95, 189, 235, 0.22), transparent 34%),
  linear-gradient(135deg, #071225 0%, #004190 48%, #08111f 100%)
`;

function calcDday(endAt: string | undefined, now: number) {
  if (!endAt) return { label: "D-day", value: "-" };
  const end = new Date(endAt).getTime();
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
  const { isLoggedIn, role } = useAuth();
  const { data: participation } = useParticipation(isLoggedIn ? id : undefined);
  const [now] = useState(() => Date.now());
  const isAdmin = role === "ADMIN";

  const selectedKey =
    pathname.includes("/notices")
      ? "notices"
      : pathname.includes("/qna")
      ? "qna"
      : pathname.includes("/final")
      ? "final"
      : pathname.includes("/leaderboard")
      ? "leaderboard"
      : pathname.includes("/prelim")
      ? "prelim"
      : "overview";

  const phases = useContestPhases(data);

  const disabledLabel = useCallback(
    (label: string, disabled: boolean) =>
      disabled ? (
        <Tooltip title={PERIOD_UNAVAILABLE_MESSAGE} placement="right">
          <span>{label}</span>
        </Tooltip>
      ) : (
        label
      ),
    []
  );

  const menuItems: MenuProps["items"] = useMemo(() => {
    return [
      { key: "overview", icon: <InfoCircleOutlined />, label: "개요" },
      ...(data?.hasPreliminary
        ? [
            {
              key: "prelim",
              icon: <OrderedListOutlined />,
              label: disabledLabel("예선", !isAdmin && !phases.canAccessPrelimPage),
              disabled: !isAdmin && !phases.canAccessPrelimPage,
            },
          ]
        : []),
      {
        key: "final",
        icon: <TrophyOutlined />,
        label: disabledLabel("본선", !isAdmin && !phases.canAccessFinalPage),
        disabled: !isAdmin && !phases.canAccessFinalPage,
      },
      {
        key: "leaderboard",
        icon: <BarChartOutlined />,
        label: disabledLabel("리더보드", !isAdmin && !phases.canAccessLeaderboardPage),
        disabled: !isAdmin && !phases.canAccessLeaderboardPage,
      },
      { key: "notices", icon: <NotificationOutlined />, label: "공지사항" },
      { key: "qna", icon: <MessageOutlined />, label: "QnA" },
    ];
  }, [
    data?.hasPreliminary,
    disabledLabel,
    isAdmin,
    phases.canAccessFinalPage,
    phases.canAccessLeaderboardPage,
    phases.canAccessPrelimPage,
  ]);

  const dday = calcDday(data?.endAt, now);
  const isRegistrationClosed = !isAdmin && phases.registrationEnded;
  const isAlreadyParticipating = participation?.participating === true;
  const applyDisabled = isAlreadyParticipating || isRegistrationClosed;
  const applyLabel = isAlreadyParticipating
    ? "신청 완료"
    : isRegistrationClosed
    ? "신청 마감"
    : "참가 신청";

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

  if (!isLoading && data && !data.hasPreliminary && pathname.includes("/prelim")) {
    return (
      <Content style={{ padding: 24 }}>
        <ErrorState
          status="404"
          title="예선이 없는 대회입니다"
          description="이 대회는 예선 단계를 운영하지 않습니다."
          primaryHref={`/contests/${id}/final`}
          primaryLabel="본선으로 이동"
        />
      </Content>
    );
  }

  if (
    !isAdmin &&
    !isLoading &&
    data &&
    pathname.includes("/prelim") &&
    !phases.canAccessPrelimPage
  ) {
    return (
      <Content style={{ padding: 24 }}>
        <ErrorState
          status="403"
          title="예선 기간이 아닙니다"
          description={PERIOD_UNAVAILABLE_MESSAGE}
          primaryHref={`/contests/${id}`}
          primaryLabel="대회 개요"
        />
      </Content>
    );
  }

  if (
    !isAdmin &&
    !isLoading &&
    data &&
    pathname.includes("/final") &&
    !phases.canAccessFinalPage
  ) {
    return (
      <Content style={{ padding: 24 }}>
        <ErrorState
          status="403"
          title="본선 기간이 아닙니다"
          description={PERIOD_UNAVAILABLE_MESSAGE}
          primaryHref={`/contests/${id}`}
          primaryLabel="대회 개요"
        />
      </Content>
    );
  }

  if (
    !isAdmin &&
    !isLoading &&
    data &&
    pathname.includes("/leaderboard") &&
    !phases.canAccessLeaderboardPage
  ) {
    return (
      <Content style={{ padding: 24 }}>
        <ErrorState
          status="403"
          title="리더보드 공개 기간이 아닙니다"
          description={PERIOD_UNAVAILABLE_MESSAGE}
          primaryHref={`/contests/${id}`}
          primaryLabel="대회 개요"
        />
      </Content>
    );
  }

  return (
    <Content style={{ padding: 24 }}>
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <Card
          style={{
            position: "relative",
            overflow: "hidden",
            border: "1px solid rgba(95, 189, 235, 0.28)",
            background: spaceBackground,
            boxShadow: "0 18px 44px rgba(15, 23, 42, 0.08)",
          }}
          styles={{ body: { padding: data?.posterUrl ? 24 : 28 } }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(90deg, rgba(7, 18, 37, 0.12), rgba(7, 18, 37, 0.02) 52%, rgba(7, 18, 37, 0.32))",
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              right: -70,
              bottom: -110,
              width: 280,
              height: 280,
              border: "1px solid rgba(95, 189, 235, 0.26)",
              borderRadius: "50%",
              boxShadow: "0 0 60px rgba(95, 189, 235, 0.18)",
            }}
          />
          {isLoading ? (
            <Skeleton active title paragraph={false} />
          ) : (
            <Row
              justify="space-between"
              align="middle"
              gutter={[24, 24]}
              style={{ position: "relative" }}
            >
              {data?.posterUrl ? (
                <Col xs={24} md={8} lg={7}>
                  <div className="contest-hero-poster-frame">
                    <Image
                      src={data.posterUrl}
                      alt={`${data.title} 포스터`}
                      width="100%"
                      height="100%"
                      className="contest-hero-poster-image"
                      preview={{ mask: "클릭하여 확대" }}
                    />
                  </div>
                </Col>
              ) : null}

              <Col xs={24} md={data?.posterUrl ? 16 : 24} lg={data?.posterUrl ? 17 : 24}>
                <Space orientation="vertical" size={14} style={{ width: "100%" }}>
                  <Space
                    style={{
                      width: "fit-content",
                      border: "1px solid rgba(255, 255, 255, 0.18)",
                      borderRadius: 999,
                      padding: "5px 12px",
                      background: "rgba(255, 255, 255, 0.1)",
                      color: "#ffffff",
                    }}
                  >
                    <ClockCircleOutlined />
                    <Text strong style={{ color: "#ffffff" }}>{dday.label}</Text>
                    <Text style={{ color: "rgba(255, 255, 255, 0.72)" }}>{dday.value}</Text>
                  </Space>

                  <Title level={1} style={{ margin: 0, color: "#ffffff", fontSize: 32, lineHeight: 1.25 }}>
                    {data?.bannerText ?? data?.title ?? "Banner"}
                  </Title>

                  <Paragraph style={{ marginBottom: 2, maxWidth: 760, color: "rgba(255, 255, 255, 0.76)", fontSize: 16 }}>
                    {data?.summary ?? "대회 소개 문구를 준비 중입니다."}
                  </Paragraph>

                  <Button
                    type={applyDisabled ? "default" : "primary"}
                    size="large"
                    disabled={applyDisabled}
                    className={applyDisabled ? "contest-hero-disabled-button" : undefined}
                    style={{
                      width: "fit-content",
                      minWidth: 140,
                      borderRadius: 999,
                      fontWeight: 700,
                      borderColor: applyDisabled ? "rgba(255, 255, 255, 0.48)" : undefined,
                      background: applyDisabled ? "rgba(255, 255, 255, 0.22)" : undefined,
                      color: applyDisabled ? "rgba(255, 255, 255, 0.82)" : undefined,
                      boxShadow: applyDisabled ? "none" : "0 10px 24px rgba(0, 65, 144, 0.22)",
                    }}
                    onClick={() => router.push(`/contests/${id}/apply`)}
                  >
                    {applyLabel}
                  </Button>
                </Space>
              </Col>
            </Row>
          )}
        </Card>

        <Row gutter={16} align="stretch">
          <Col xs={24} md={6} lg={5}>
            <Card style={{ height: "100%" }}>
              <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                items={menuItems}
                style={{ borderInlineEnd: "none" }}
                onClick={(e) => {
                  const key = e.key;
                  if (key === "overview") router.push(`/contests/${id}`);
                  if (key === "notices") router.push(`/contests/${id}/notices`);
                  if (key === "qna") router.push(`/contests/${id}/qna`);
                  if (key === "prelim") router.push(`/contests/${id}/prelim?tab=guide`);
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
