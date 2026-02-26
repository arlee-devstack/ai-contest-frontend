"use client";

import { Card, Typography } from "antd";

const { Title, Paragraph } = Typography;

export default function LeaderboardPage() {
  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        리더보드
      </Title>
      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
        나중에 리더보드 구현 예정.
      </Paragraph>
    </Card>
  );
}