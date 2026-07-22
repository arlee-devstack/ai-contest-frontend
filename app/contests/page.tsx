"use client";

import { useMemo, useState } from "react";

import {
  CalendarOutlined,
  ClockCircleOutlined,
  ExperimentOutlined,
  FileDoneOutlined,
  RightOutlined,
  SearchOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { Card, Row, Col, Typography, Tag, Button, Space, Skeleton, Empty, Divider, Pagination, Input, Segmented } from "antd";
import { useRouter } from "next/navigation";
import { useContests } from "@/lib/queries/useContest";
import type { ContestItem } from "@/lib/api/contests.client";

const { Title, Text, Paragraph } = Typography;
const PAGE_SIZE = 9;
type ContestFilter = "ALL" | "OPEN" | "ONGOING" | "UPCOMING";

const spaceBackground = `
  radial-gradient(circle at 14% 18%, rgba(198, 163, 0, 0.9) 0 2px, transparent 3px),
  radial-gradient(circle at 78% 24%, rgba(95, 189, 235, 0.75) 0 2px, transparent 3px),
  radial-gradient(circle at 88% 72%, rgba(198, 163, 0, 0.7) 0 2px, transparent 3px),
  radial-gradient(circle at 28% 76%, rgba(19, 135, 200, 0.65) 0 2px, transparent 3px),
  radial-gradient(circle at 70% 66%, rgba(255, 255, 255, 0.6) 0 1px, transparent 2px),
  radial-gradient(ellipse at 72% 18%, rgba(95, 189, 235, 0.22), transparent 34%),
  linear-gradient(135deg, #071225 0%, #004190 48%, #08111f 100%)
`;

function statusMeta(status?: ContestItem["status"]) {
  if (status === "ONGOING") {
    return {
      label: "진행중",
      color: "green",
      border: "#b7eb8f",
    };
  }
  if (status === "UPCOMING") {
    return {
      label: "예정",
      color: "blue",
      border: "#91caff",
    };
  }
  if (status === "ENDED") {
    return {
      label: "종료",
      color: "default",
      border: "#d9d9d9",
    };
  }
  return {
    label: "미정",
    color: "default",
    border: "#d9d9d9",
  };
}

function formatRange(startAt?: string, endAt?: string) {
  const s = startAt ? new Date(startAt).toLocaleDateString("ko-KR") : "-";
  const e = endAt ? new Date(endAt).toLocaleDateString("ko-KR") : "-";
  return `${s} ~ ${e}`;
}

function stripHtml(value?: string) {
  return value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function getDeadlineText(endAt?: string, status?: ContestItem["status"]) {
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
  if (contest.hasPreliminary) return "예선 + 본선";
  return "본선";
}

function getStartTime(contest: ContestItem) {
  if (!contest.startAt) return Number.NEGATIVE_INFINITY;

  const time = new Date(contest.startAt).getTime();
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

function matchesFilter(contest: ContestItem, filter: ContestFilter) {
  if (filter === "ALL") return true;
  if (filter === "OPEN") {
    return contest.status === "ONGOING" || contest.status === "UPCOMING";
  }
  return contest.status === filter;
}

function getSearchText(contest: ContestItem) {
  return [contest.title, contest.summary, stripHtml(contest.description)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function ContestSkeletonGrid() {
  return (
    <Row gutter={[20, 20]}>
      {Array.from({ length: 6 }).map((_, i) => (
        <Col key={i} xs={24} md={12} xl={8}>
          <Card style={{ borderRadius: 16 }}>
            <Skeleton active title paragraph={{ rows: 4 }} />
          </Card>
        </Col>
      ))}
    </Row>
  );
}

export default function ContestsPage() {
  const router = useRouter();
  const { data, isLoading, isError, error } = useContests();
  const [currentPage, setCurrentPage] = useState(1);
  const [filter, setFilter] = useState<ContestFilter>("ALL");
  const [searchKeyword, setSearchKeyword] = useState("");
  const contests = useMemo(() => data ?? [], [data]);
  const filteredContests = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();

    return contests.filter((contest) => {
      if (!matchesFilter(contest, filter)) return false;
      if (!keyword) return true;
      return getSearchText(contest).includes(keyword);
    });
  }, [contests, filter, searchKeyword]);
  const sortedContests = useMemo(
    () =>
      [...filteredContests].sort((a, b) => {
        const startDiff = getStartTime(b) - getStartTime(a);
        if (startDiff !== 0) return startDiff;
        return b.id - a.id;
      }),
    [filteredContests]
  );
  const totalPages = Math.max(1, Math.ceil(sortedContests.length / PAGE_SIZE));
  const activePage = Math.min(currentPage, totalPages);
  const pagedContests = sortedContests.slice(
    (activePage - 1) * PAGE_SIZE,
    activePage * PAGE_SIZE
  );
  const ongoingCount = contests.filter((contest) => contest.status === "ONGOING").length;
  const upcomingCount = contests.filter((contest) => contest.status === "UPCOMING").length;
  const openCount = ongoingCount + upcomingCount;
  const handleFilterChange = (value: ContestFilter) => {
    setFilter(value);
    setCurrentPage(1);
  };
  const handleSearchChange = (value: string) => {
    setSearchKeyword(value);
    setCurrentPage(1);
  };
  const filterOptions: { label: string; value: ContestFilter }[] = [
    { label: "전체 " + contests.length, value: "ALL" },
    { label: "참여 가능 " + openCount, value: "OPEN" },
    { label: "진행중 " + ongoingCount, value: "ONGOING" },
    { label: "예정 " + upcomingCount, value: "UPCOMING" },
  ];

  return (
    <div style={{ padding: "8px 0 40px" }}>
      <Space orientation="vertical" size={24} style={{ width: "100%" }}>
        <section
          style={{
            position: "relative",
            border: "1px solid rgba(95, 189, 235, 0.28)",
            borderRadius: 20,
            padding: 28,
            background: spaceBackground,
            boxShadow: "0 18px 44px rgba(15, 23, 42, 0.07)",
            overflow: "hidden",
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(90deg, rgba(7, 18, 37, 0.18), rgba(7, 18, 37, 0.02) 52%, rgba(7, 18, 37, 0.3))",
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              right: -72,
              top: -88,
              width: 260,
              height: 260,
              border: "1px solid rgba(95, 189, 235, 0.28)",
              borderRadius: "50%",
              boxShadow: "0 0 60px rgba(95, 189, 235, 0.2)",
            }}
          />
          <Row gutter={[24, 24]} align="middle" justify="space-between">
            <Col xs={24} lg={14}>
              <Space orientation="vertical" size={12} style={{ position: "relative" }}>
                <Tag
                  color="blue"
                  style={{
                    width: "fit-content",
                    borderRadius: 999,
                    borderColor: "rgba(95, 189, 235, 0.42)",
                    background: "rgba(255, 255, 255, 0.12)",
                    color: "#ffffff",
                  }}
                >
                  AI Competition
                </Tag>
                <div>
                  <Title level={2} style={{ margin: 0, color: "#ffffff", letterSpacing: 0 }}>
                    경진대회
                  </Title>
                  <Paragraph
                    style={{
                      margin: "8px 0 0",
                      color: "rgba(255, 255, 255, 0.78)",
                      fontSize: 16,
                      maxWidth: 620,
                    }}
                  >
                    참여 가능한 대회를 확인하고, 개요와 일정, 제출 조건을 한 번에 살펴보세요.
                  </Paragraph>
                </div>
              </Space>
            </Col>

            <Col xs={24} lg={10}>
              <Row gutter={[12, 12]} style={{ position: "relative" }}>
                {[
                  { label: "참여 가능", value: openCount, icon: <TrophyOutlined /> },
                  { label: "진행중", value: ongoingCount, icon: <ClockCircleOutlined /> },
                  { label: "예정", value: upcomingCount, icon: <CalendarOutlined /> },
                ].map((item) => (
                  <Col key={item.label} xs={8}>
                    <div
                      style={{
                        minHeight: 96,
                        border: "1px solid rgba(255, 255, 255, 0.18)",
                        borderRadius: 14,
                        padding: "14px 12px",
                        background: "rgba(255, 255, 255, 0.1)",
                        backdropFilter: "blur(8px)",
                      }}
                    >
                      <div style={{ color: "#5fbdeb", fontSize: 20 }}>{item.icon}</div>
                      <Text
                        strong
                        style={{ display: "block", color: "#ffffff", fontSize: 24, lineHeight: 1.2 }}
                      >
                        {item.value}
                      </Text>
                      <Text style={{ color: "rgba(255, 255, 255, 0.68)", fontSize: 13 }}>
                        {item.label}
                      </Text>
                    </div>
                  </Col>
                ))}
              </Row>
            </Col>
          </Row>
        </section>

        {isLoading && <ContestSkeletonGrid />}

        {!isLoading && (isError || !data) && (
          <Card style={{ borderRadius: 16 }}>
            <Title level={5} style={{ marginTop: 0 }}>불러오기 실패</Title>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {error instanceof Error
                ? error.message
                : "대회 목록을 불러오지 못했습니다."}
            </Paragraph>
          </Card>
        )}

        {!isLoading && data && data.length === 0 && (
          <Card style={{ borderRadius: 16 }}>
            <Empty description="등록된 경진대회가 없습니다." />
          </Card>
        )}

        {!isLoading && data && data.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Segmented
              value={filter}
              options={filterOptions}
              onChange={(value) => handleFilterChange(value as ContestFilter)}
            />
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="대회 검색"
              value={searchKeyword}
              onChange={(event) => handleSearchChange(event.target.value)}
              style={{ width: 280, maxWidth: "100%" }}
            />
          </div>
        )}

        {!isLoading && data && data.length > 0 && sortedContests.length === 0 && (
          <Card style={{ borderRadius: 16 }}>
            <Empty description="조건에 맞는 경진대회가 없습니다." />
          </Card>
        )}

        {!isLoading && data && sortedContests.length > 0 && (
          <>
            <Row gutter={[20, 20]}>
            {pagedContests.map((c) => (
              <Col key={c.id} xs={24} md={12} xl={8}>
                <Card
                  hoverable
                  style={{
                    height: "100%",
                    borderRadius: 18,
                    borderColor: "#e2e8f0",
                    background: "#ffffff",
                    boxShadow: "0 12px 30px rgba(15, 23, 42, 0.06)",
                    overflow: "hidden",
                  }}
                  styles={{ body: { height: "100%", padding: 0 } }}
                >
                  <div style={{ display: "flex", flexDirection: "column", minHeight: 280 }}>
                    <div
                      style={{
                        position: "relative",
                        minHeight: 148,
                        padding: 18,
                        background: c.posterUrl
                          ? `linear-gradient(rgba(7, 18, 37, 0.28), rgba(7, 18, 37, 0.42)), url("${c.posterUrl}") center / cover no-repeat`
                          : spaceBackground,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        aria-hidden
                        style={{
                          position: "absolute",
                          right: -42,
                          bottom: -58,
                          width: 160,
                          height: 160,
                          border: "1px solid rgba(95, 189, 235, 0.32)",
                          borderRadius: "50%",
                        }}
                      />
                      <Space wrap style={{ position: "relative", marginBottom: 22 }}>
                        <Tag color={statusMeta(c.status).color} style={{ borderRadius: 999 }}>
                          {statusMeta(c.status).label}
                        </Tag>
                        <Tag
                          style={{
                            borderRadius: 999,
                            borderColor: "rgba(255, 255, 255, 0.32)",
                            background: "rgba(255, 255, 255, 0.12)",
                            color: "#ffffff",
                          }}
                        >
                          {getDeadlineText(c.endAt, c.status)}
                        </Tag>
                      </Space>
                    </div>

                    <div style={{ display: "flex", flex: 1, flexDirection: "column", padding: 24 }}>
                      <Title level={4} style={{ margin: 0, lineHeight: 1.35 }}>
                        {c.title}
                      </Title>
                      <Paragraph
                        ellipsis={{ rows: 2 }}
                        style={{ margin: "12px 0 18px", color: "#475569", minHeight: 44 }}
                      >
                        {c.summary ?? stripHtml(c.description) ?? "대회 소개 문구를 준비 중입니다."}
                      </Paragraph>

                      <Divider style={{ margin: "0 0 16px" }} />

                      <Space orientation="vertical" size={10} style={{ width: "100%", flex: 1 }}>
                        <Space align="start">
                          <CalendarOutlined style={{ color: "#004190", marginTop: 3 }} />
                          <div>
                            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                              대회 기간
                            </Text>
                            <Text>{formatRange(c.startAt, c.endAt)}</Text>
                          </div>
                        </Space>
                        <Space align="start">
                          <ExperimentOutlined style={{ color: "#004190", marginTop: 3 }} />
                          <div>
                            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                              운영 단계
                            </Text>
                            <Text>{phaseText(c)}</Text>
                          </div>
                        </Space>
                        <Space align="start">
                          <FileDoneOutlined style={{ color: "#004190", marginTop: 3 }} />
                          <div>
                            <Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                              제출 제한
                            </Text>
                            <Text>
                              하루 {c.submissionLimitCount}회 · {c.submissionLimitResetTime}
                            </Text>
                          </div>
                        </Space>
                      </Space>

                      <Button
                        type="primary"
                        size="large"
                        icon={<RightOutlined />}
                        iconPlacement="end"
                        block
                        style={{ marginTop: 22, borderRadius: 999, fontWeight: 700 }}
                        onClick={() => router.push(`/contests/${c.id}`)}
                      >
                        개요 보기
                      </Button>
                    </div>
                  </div>
                </Card>
              </Col>
            ))}
            </Row>
            {sortedContests.length > PAGE_SIZE && (
              <div style={{ display: "flex", justifyContent: "center" }}>
                <Pagination
                  current={activePage}
                  pageSize={PAGE_SIZE}
                  total={sortedContests.length}
                  showSizeChanger={false}
                  onChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}
      </Space>
    </div>
  );
}
