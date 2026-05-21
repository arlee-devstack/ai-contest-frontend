"use client";

import { Card, Typography, Space } from "antd";

const { Title, Paragraph, Text } = Typography;

export default function PrelimGuidePanel() {
  return (
    <Card variant="borderless">
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <Title level={4} style={{ margin: 0 }}>
          예선 안내
        </Title>

        <Paragraph style={{ marginBottom: 0 }}>
          예선 퀴즈는 팀장만 응시할 수 있습니다.
        </Paragraph>

        <Paragraph style={{ marginBottom: 0 }}>
          퀴즈는 한 번 시작하면 재진입할 수 없으며, 중간 이탈 시점까지 저장된 답안 기준으로 자동 제출 처리됩니다.
        </Paragraph>

        <Paragraph style={{ marginBottom: 0 }}>
          제한 시간은 <Text strong>5분</Text>입니다.
        </Paragraph>

        <Paragraph style={{ marginBottom: 0 }}>
          퀴즈는 <Text strong>AI</Text>, <Text strong>SPACE</Text> 두 종류로 나뉘어 있습니다.
        </Paragraph>
      </Space>
    </Card>
  );
}