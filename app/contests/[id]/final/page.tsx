"use client";

import { Card, Typography } from "antd";

const { Title, Paragraph } = Typography;

export default function FinalPage() {
  return (
    <Card>
      <Title level={4} style={{ marginTop: 0 }}>
        본선
      </Title>
      <Paragraph type="secondary" style={{ marginBottom: 0 }}>
        나중에 본선 내용 구현 예정.
      </Paragraph>
    </Card>
  );
}