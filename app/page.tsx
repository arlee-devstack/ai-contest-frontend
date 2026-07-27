"use client";

import Link from "next/link";
import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileDoneOutlined,
  RightOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  Empty,
  Row,
  Skeleton,
  Space,
  Tag,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { useContests } from "@/lib/queries/useContest";
import type { ContestItem } from "@/lib/api/contests.client";

const { Title, Paragraph, Text } = Typography;

const heroBackground = `
  linear-gradient(120deg, rgba(0, 65, 144, 0.96) 0%, rgba(5, 30, 67, 0.98) 56%, rgba(8, 17, 31, 1) 100%),
  repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 80px),
  repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 80px)
`;

function statusMeta(status?: ContestItem["status"] | null) {
  if (status === "ONGOING") return { label: "진행중", color: "green" };
  if (status === "UPCOMING") return { label: "예정", color: "blue" };
  if (status === "ENDED") return { label: "종료", color: "default" };
  return { label: "미정", color: "default" };
}

function stripHtml(value?: string) {
  return value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function formatRange(startAt?: string, endAt?: string) {
  const format = (value?: string) =>
    value
      ? new Date(value).toLocaleDateString("ko-KR", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
      : "-";

  return `${format(startAt)} - ${format(endAt)}`;
}

function deadlineText(endAt?: string, status?: ContestItem["status"] | null) {
  if (!endAt) return "일정 미정";
  if (status === "ENDED") return "마감";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const end = new Date(endAt);
  end.setHours(0, 0, 0, 0);

  const diff = Math.ceil((end.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return "마감";
  if (diff === 0) return "오늘 마감";
  return `D-${diff}`;
}

function phaseText(contest: ContestItem) {
  return contest.hasPreliminary ? "예선 + 본선" : "본선";
}

function pickActiveContests(contests: ContestItem[], now = Date.now()) {
  return contests
    .filter((contest) => {
      if (contest.status === "ONGOING") return true;
      if (contest.status !== "UPCOMING" || !contest.openedAt) return false;

      const openedAt = new Date(contest.openedAt).getTime();
      return Number.isFinite(openedAt) && openedAt <= now;
    })
    .sort((a, b) => {
      const aTime = a.endAt
        ? new Date(a.endAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      const bTime = b.endAt
        ? new Date(b.endAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    })
    .slice(0, 4);
}

function ContestCard({ contest }: { contest: ContestItem }) {
  const router = useRouter();
  const summary =
    contest.summary ??
    stripHtml(contest.description) ??
    "대회 소개 문구를 준비 중입니다.";
  const status = statusMeta(contest.status);

  return (
    <Card
      hoverable
      style={{
        height: "100%",
        borderRadius: 8,
        borderColor: "#dfe5ee",
        boxShadow: "0 10px 26px rgba(15, 23, 42, 0.06)",
      }}
      styles={{ body: { height: "100%", padding: 0 } }}
      onClick={() => router.push(`/contests/${contest.id}`)}
    >
      <div
        style={{
          display: "flex",
          minHeight: 256,
          height: "100%",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            borderBottom: "1px solid #eef2f7",
            padding: "18px 20px 16px",
            background:
              "linear-gradient(135deg, rgba(0, 65, 144, 0.08), rgba(19, 135, 200, 0.07))",
          }}
        >
          <Space wrap size={[8, 8]}>
            <Tag
              color={status.color}
              style={{ borderRadius: 999, marginInlineEnd: 0 }}
            >
              {status.label}
            </Tag>
            <Tag
              style={{
                borderRadius: 999,
                marginInlineEnd: 0,
                borderColor: "rgba(0, 65, 144, 0.18)",
                color: "#004190",
              }}
            >
              {deadlineText(contest.endAt, contest.status)}
            </Tag>
          </Space>
          <Title level={4} style={{ margin: "14px 0 0", lineHeight: 1.35 }}>
            {contest.title}
          </Title>
        </div>

        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            padding: 20,
          }}
        >
          <Paragraph
            ellipsis={{ rows: 2 }}
            style={{ minHeight: 44, margin: "0 0 18px", color: "#475569" }}
          >
            {summary}
          </Paragraph>

          <Space orientation="vertical" size={10} style={{ width: "100%", flex: 1 }}>
            <Space align="start">
              <CalendarOutlined style={{ color: "#004190", marginTop: 3 }} />
              <Text>{formatRange(contest.startAt, contest.endAt)}</Text>
            </Space>
            <Space align="start">
              <TrophyOutlined style={{ color: "#004190", marginTop: 3 }} />
              <Text>{phaseText(contest)}</Text>
            </Space>
            <Space align="start">
              <FileDoneOutlined style={{ color: "#004190", marginTop: 3 }} />
              <Text>하루 {contest.submissionLimitCount}회 제출</Text>
            </Space>
          </Space>

          <Button
            type="link"
            icon={<RightOutlined />}
            iconPlacement="end"
            style={{
              alignSelf: "flex-start",
              marginTop: 16,
              padding: 0,
              fontWeight: 700,
            }}
            onClick={(event) => {
              event.stopPropagation();
              router.push(`/contests/${contest.id}`);
            }}
          >
            개요 보기
          </Button>
        </div>
      </div>
    </Card>
  );
}

function ContestSkeletons() {
  return (
    <Row gutter={[18, 18]}>
      {Array.from({ length: 4 }).map((_, index) => (
        <Col key={index} xs={24} md={12} xl={6}>
          <Card style={{ borderRadius: 8 }}>
            <Skeleton active paragraph={{ rows: 5 }} />
          </Card>
        </Col>
      ))}
    </Row>
  );
}

export default function HomePage() {
  const { data, isLoading, isError } = useContests();
  const contests = data ?? [];
  const activeContests = pickActiveContests(contests);
  const ongoingCount = contests.filter(
    (contest) => contest.status === "ONGOING",
  ).length;
  const upcomingCount = contests.filter(
    (contest) => contest.status === "UPCOMING",
  ).length;
  const endedCount = contests.filter(
    (contest) => contest.status === "ENDED",
  ).length;

  return (
    <div style={{ padding: "4px 0 40px" }}>
      <Space orientation="vertical" size={34} style={{ width: "100%" }}>
        <section
          style={{
            position: "relative",
            minHeight: 360,
            borderRadius: 8,
            overflow: "hidden",
            background: heroBackground,
            color: "#ffffff",
            boxShadow: "0 18px 42px rgba(15, 23, 42, 0.1)",
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(90deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 84px), linear-gradient(0deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 84px)",
              opacity: 0.42,
            }}
          />
          <Row
            gutter={[24, 24]}
            align="middle"
            style={{
              position: "relative",
              minHeight: 360,
              padding: "42px 36px",
            }}
          >
            <Col xs={24} lg={16}>
              <Space
                orientation="vertical"
                size={18}
                style={{ justifyContent: "center", width: "100%" }}
              >
                <Tag
                  style={{
                    width: "fit-content",
                    borderRadius: 999,
                    borderColor: "rgba(255,255,255,0.28)",
                    background: "rgba(255,255,255,0.12)",
                    color: "#ffffff",
                    fontWeight: 700,
                  }}
                >
                  AI Competition Platform
                </Tag>
                <div>
                  <Title
                    style={{
                      maxWidth: 760,
                      margin: 0,
                      color: "#ffffff",
                      fontSize: 46,
                      lineHeight: 1.18,
                      letterSpacing: 0,
                    }}
                  >
                    우주 규모의 데이터, 당신의 모델로 풀어보세요
                  </Title>
                  <Paragraph
                    style={{
                      maxWidth: 680,
                      margin: "16px 0 0",
                      color: "rgba(255,255,255,0.78)",
                      fontSize: 17,
                      lineHeight: 1.72,
                    }}
                  >
                    별, 은하, 그리고 데이터 — AI가 닿을 수 있는 가장 먼 곳
                  </Paragraph>
                </div>
                <Space wrap size={12}>
                  <Link href="/contests">
                    <Button
                      type="primary"
                      size="large"
                      icon={<ArrowRightOutlined />}
                      iconPlacement="end"
                    >
                      경진대회 보기
                    </Button>
                  </Link>
                </Space>
              </Space>
            </Col>

            <Col xs={24} lg={8}>
              <div
                style={{
                  border: "1px solid rgba(255,255,255,0.18)",
                  borderRadius: 8,
                  padding: 22,
                  background: "rgba(255,255,255,0.1)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <Row gutter={[12, 12]}>
                  {[
                    { label: "등록 대회", value: contests.length, icon: <TrophyOutlined /> },
                    { label: "진행중", value: ongoingCount, icon: <ClockCircleOutlined /> },
                    { label: "예정", value: upcomingCount, icon: <CalendarOutlined /> },
                    { label: "완료", value: endedCount, icon: <CheckCircleOutlined /> },
                  ].map((item) => (
                    <Col key={item.label} xs={12} sm={6} lg={12}>
                      <div
                        style={{
                          minHeight: 92,
                          borderTop: "2px solid rgba(95, 189, 235, 0.58)",
                          padding: "12px 4px 0",
                        }}
                      >
                        <div style={{ color: "#5fbdeb", fontSize: 20 }}>
                          {item.icon}
                        </div>
                        <Text
                          strong
                          style={{
                            display: "block",
                            color: "#ffffff",
                            fontSize: 28,
                            lineHeight: 1.15,
                          }}
                        >
                          {item.value}
                        </Text>
                        <Text
                          style={{
                            color: "rgba(255,255,255,0.68)",
                            fontSize: 13,
                          }}
                        >
                          {item.label}
                        </Text>
                      </div>
                    </Col>
                  ))}
                </Row>
              </div>
            </Col>
          </Row>
        </section>

        <section>
          <div
            style={{
              display: "flex",
              alignItems: "end",
              justifyContent: "space-between",
              gap: 16,
              marginBottom: 18,
            }}
          >
            <div>
              <Text strong style={{ color: "#004190" }}>
                Active Competitions
              </Text>
              <Title level={3} style={{ margin: "4px 0 0", letterSpacing: 0 }}>
                참여 가능한 경진대회
              </Title>
            </div>
            <Link href="/contests">
              <Button
                type="link"
                icon={<ArrowRightOutlined />}
                iconPlacement="end"
                style={{ fontWeight: 700 }}
              >
                전체보기
              </Button>
            </Link>
          </div>

          {isLoading && <ContestSkeletons />}

          {!isLoading && isError && (
            <Card style={{ borderRadius: 8 }}>
              <Title level={5} style={{ marginTop: 0 }}>
                대회 목록을 불러오지 못했습니다
              </Title>
              <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                잠시 후 다시 시도해주세요.
              </Paragraph>
            </Card>
          )}

          {!isLoading && !isError && activeContests.length === 0 && (
            <Card style={{ borderRadius: 8 }}>
              <Empty description="참가 신청 및 진행중인 경진대회가 없습니다." />
            </Card>
          )}

          {!isLoading && !isError && activeContests.length > 0 && (
            <Row gutter={[18, 18]}>
              {activeContests.map((contest) => (
                <Col key={contest.id} xs={24} md={12} xl={6}>
                  <ContestCard contest={contest} />
                </Col>
              ))}
            </Row>
          )}
        </section>

      </Space>
    </div>
  );
}
