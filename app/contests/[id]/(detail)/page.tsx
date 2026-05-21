"use client";

import { Button, Card, Col, Collapse, Descriptions, Progress, Row, Space, Statistic, Table, Typography } from "antd";
import {
  CalendarOutlined,
  FieldTimeOutlined,
  SendOutlined,
  FlagOutlined,
  ExclamationOutlined,
  CheckOutlined,
} from "@ant-design/icons";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useContest } from "@/lib/queries/useContest";
import dayjs from "dayjs";
import "dayjs/locale/ko";

const { Title, Paragraph, Text } = Typography;

function formatDateTime(value?: string) {
  if (!value) return "-";
  return dayjs(value).locale("ko").format("YY.MM.DD HH:mm");
}

function getStepStatus(value: string | undefined, now: number) {
  if (!value) return "wait";
  return new Date(value).getTime() <= now ? "finish" : "wait";
}

function getStepIcon(title: string) {
  if (title.includes("시작")) {
    return { icon: <FlagOutlined />, color: "#1890ff" };
  }
  if (title.includes("마감")) {
    return { icon: <ExclamationOutlined />, color: "#1890ff" };
  }
  if (title.includes("발표")) {
    return { icon: <CheckOutlined />, color: "#1890ff" };
  }
  return { icon: <CalendarOutlined />, color: "#1890ff" };
}

export default function ContestOverviewPage() {
  const params = useParams<{ id: string }>();
  const contestId = Number.parseInt(params.id, 10);
  const { data: contest } = useContest(contestId);
  const [now] = useState(() => Date.now());

  const scheduleItems = useMemo(() => {
    if (!contest) return [];

    const rows = [
      ["대회 오픈", contest.openedAt],
      ["참가 신청 마감", contest.registrationDeadlineAt],
      ...(contest.hasPreliminary
        ? [
          ["예선 시작", contest.preliminaryStartAt],
          ["예선 마감", contest.preliminaryEndAt],
          ["예선 결과 발표", contest.preliminaryResultAt],
        ]
        : []),
      ["본선 시작", contest.finalStartAt],
      ["본선 마감", contest.finalEndAt],
      ["본선 결과 발표", contest.finalResultAt],
    ] as const;

    return rows.map(([title, value]) => ({
      title,
      description: formatDateTime(value),
      status: getStepStatus(value, now),
    }));
  }, [contest, now]);

  const currentIndex = (() => {
    const nextIndex = scheduleItems.findIndex((item) => item.status === "wait");
    if (nextIndex === -1) return scheduleItems.length > 0 ? scheduleItems.length - 1 : 0;
    return nextIndex;
  })();

  const nextSchedule = scheduleItems[currentIndex + 1] ?? scheduleItems[currentIndex] ?? null;

  const scrollToHash = (hash: string) => {
    window.location.hash = hash;
    document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card>
            <Statistic
              title="다음 일정"
              value={nextSchedule?.title ?? "-"}
              prefix={<CalendarOutlined />}
            />
            <Text type="secondary">{nextSchedule?.description ?? "-"}</Text>
            <div style={{ marginTop: 12 }}>
              <Button icon={<FieldTimeOutlined />} onClick={() => scrollToHash("schedule")}>
                전체 일정 보기
              </Button>
            </div>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card>
            <Statistic
              title="대회별 제출 제한"
              value={`${contest?.submissionLimitCount ?? 5}회`}
              prefix={<SendOutlined />}
              suffix={`/ 일`}
            />
            <Text type="secondary">
              초기화 시각 {contest?.submissionLimitResetTime ?? "00:00:00"}
            </Text>
            <div style={{ marginTop: 12 }}>
              <Button icon={<SendOutlined />} onClick={() => scrollToHash("submission-policy")}>
                제출 정책 보기
              </Button>
            </div>
          </Card>
        </Col>
      </Row>

      <Card>
        <Title level={4} style={{ marginTop: 0 }}>
          개요
        </Title>
        {contest?.descriptionFormat === "html" ? (
          <div dangerouslySetInnerHTML={{ __html: contest.description ?? "" }} />
        ) : (
          <Paragraph style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>
            {contest?.description || "대회 설명을 준비 중입니다."}
          </Paragraph>
        )}
      </Card>

      <Card id="schedule" title="일정">
        <Table
          columns={[
            {
              title: "단계",
              dataIndex: "title",
              key: "title",
              render: (text) => (
                <Space size={8}>
                  <div style={{ fontSize: 14, color: getStepIcon(text).color }}>
                    {getStepIcon(text).icon}
                  </div>
                  <Text>{text}</Text>
                </Space>
              ),
            },
            {
              title: "일시",
              dataIndex: "description",
              key: "description",
              render: (text) => <Text type="secondary">{text}</Text>,
            },
            {
              title: "상태",
              dataIndex: "status",
              key: "status",
              render: (status) => {
                const statusMap = {
                  finish: { label: "완료", color: "#52c41a" },
                  wait: { label: "대기", color: "#1890ff" },
                };
                const statusInfo = statusMap[status as keyof typeof statusMap] || { label: "-", color: "#999" };
                return (
                  <div
                    style={{
                      display: "inline-block",
                      padding: "4px 12px",
                      borderRadius: 4,
                      background: `${statusInfo.color}20`,
                      color: statusInfo.color,
                      fontSize: 12,
                    }}
                  >
                    {statusInfo.label}
                  </div>
                );
              },
            },
          ]}
          dataSource={scheduleItems.map((item, index) => ({
            ...item,
            key: index,
          }))}
          pagination={false}
          size="small"
          showHeader={false}
        />
      </Card>

      <Card id="submission-policy" title="제출 정책">
        <Descriptions bordered size="small" column={1}>
          <Descriptions.Item label="하루 제출 제한">
            {contest?.submissionLimitCount ?? 5}회
          </Descriptions.Item>
          <Descriptions.Item label="초기화 시각">
            {contest?.submissionLimitResetTime ?? "00:00:00"}
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </Space>
  );
}
