"use client";

import { Card, Row, Col, Typography, Tag, Button, Space, Skeleton, Empty } from "antd";
import { useRouter } from "next/navigation";
import { useContests } from "@/lib/queries/useContest";
import type { ContestItem } from "@/lib/api/contests.client";

const { Title, Text, Paragraph } = Typography;

function statusTag(status?: ContestItem["status"]) {
  if (status === "ONGOING") return <Tag color="green">진행중</Tag>;
  if (status === "UPCOMING") return <Tag color="blue">예정</Tag>;
  if (status === "ENDED") return <Tag>종료</Tag>;
  return <Tag>미정</Tag>;
}

function formatRange(startAt?: string, endAt?: string) {
  const s = startAt ? new Date(startAt).toLocaleDateString() : "-";
  const e = endAt ? new Date(endAt).toLocaleDateString() : "-";
  return `${s} ~ ${e}`;
}

export default function ContestsPage() {
  const router = useRouter();
  const { data, isLoading, isError, error } = useContests();

  return (
    <div style={{ padding: 24 }}>
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>경진대회</Title>
          <Text type="secondary">참여 가능한 경진대회 목록입니다.</Text>
        </div>

        {isLoading && (
          <Row gutter={[16, 16]}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Col key={i} xs={24} md={12} lg={8}>
                <Card>
                  <Skeleton active title paragraph={{ rows: 3 }} />
                </Card>
              </Col>
            ))}
          </Row>
        )}

        {!isLoading && (isError || !data) && (
          <Card>
            <Title level={5} style={{ marginTop: 0 }}>불러오기 실패</Title>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {(error as any)?.message ?? "대회 목록을 불러오지 못했습니다."}
            </Paragraph>
          </Card>
        )}

        {!isLoading && data && data.length === 0 && <Empty description="등록된 경진대회가 없습니다." />}

        {!isLoading && data && data.length > 0 && (
          <Row gutter={[16, 16]}>
            {data.map((c) => (
              <Col key={c.id} xs={24} md={12} lg={8}>
                <Card
                  title={
                    <Space>
                      {statusTag(c.status)}
                      <span>{c.title}</span>
                    </Space>
                  }
                  actions={[
                    <Button
                      key="enter"
                      type="primary"
                      onClick={() => router.push(`/contests/${c.id}/prelim?tab=quiz`)}
                    >
                      들어가기
                    </Button>,
                  ]}
                >
                  <Space direction="vertical" size={8} style={{ width: "100%" }}>
                    <Text type="secondary">{formatRange(c.startAt, c.endAt)}</Text>
                    <Paragraph ellipsis={{ rows: 2 }} style={{ marginBottom: 0 }}>
                      {c.shortDescription ?? "대회 설명(요약)을 여기에 표시합니다."}
                    </Paragraph>
                  </Space>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Space>
    </div>
  );
}