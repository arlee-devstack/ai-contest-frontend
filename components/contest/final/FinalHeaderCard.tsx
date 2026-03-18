"use client";

import React from "react";
import { Alert, Card, Divider, Space, Tag, Typography } from "antd";

const { Title, Text } = Typography;

export default function FinalHeaderCard() {
  return (
    <Card>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0 }}>
            본선
          </Title>
          <Text type="secondary">
            Kubeflow Notebook / Pipeline 기반 실행 및 제출
          </Text>
        </div>

        <Space>
          <Tag color="gold">D-day</Tag>
          <Text strong>+00</Text>
        </Space>
      </div>

      <Divider />

      <Alert
        type="info"
        showIcon
        message="안내"
        description="본선은 (1) 파이프라인 업로드/실행 또는 (2) 노트북 환경에서 실험 후 (3) 제출로 진행합니다."
      />
    </Card>
  );
}