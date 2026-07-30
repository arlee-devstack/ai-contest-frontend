"use client";

import { Card, Space, Tag, Typography } from "antd";

const { Title, Paragraph, Text } = Typography;

function formatTime(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const min = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function PrelimQuizHeader({
  title,
  description,
  quizType,
  secondsLeft,
  durationSeconds,
}: {
  title: string;
  description: string | null;
  quizType: string;
  secondsLeft: number;
  durationSeconds: number;
}) {
  const danger = secondsLeft <= 30;

  return (
    <Card>
      <Space
        orientation="vertical"
        size={8}
        style={{ width: "100%" }}
      >
        <Space align="center">
          <Title level={3} style={{ margin: 0 }}>
            {title}
          </Title>
          <Tag color={quizType === "AI" ? "blue" : "purple"}>{quizType}</Tag>
        </Space>

        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
          {description}
        </Paragraph>

        <Text type="secondary">제한시간: {formatTime(durationSeconds)}</Text>

        <Text strong type={danger ? "danger" : undefined}>
          남은 시간: {formatTime(secondsLeft)}
        </Text>
      </Space>
    </Card>
  );
}
