"use client";

import { Card, Typography } from "antd";

const { Title, Text } = Typography;

export default function FinalHeaderCard() {
  return (
    <Card>
      <div>
        <Title level={4} style={{ margin: 0 }}>
          본선
        </Title>
        <Text type="secondary">
          Kubeflow Notebook / Pipeline 기반 실행 및 제출
        </Text>
      </div>
    </Card>
  );
}