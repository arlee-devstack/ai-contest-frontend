"use client";

import { Affix, Card, Button, Row, Col, Typography } from "antd";

const { Text } = Typography;

export default function PrelimQuizSubmitBar({
  answeredCount,
  totalCount,
  submitting,
  onSubmit,
}: {
  answeredCount: number;
  totalCount: number;
  submitting?: boolean;
  onSubmit: () => void;
}) {
  return (
    <Affix offsetBottom={16}>
      <Card>
        <Row justify="space-between" align="middle">
          <Col>
            <Text>
              답변 완료: {answeredCount} / {totalCount}
            </Text>
          </Col>

          <Col>
            <Button type="primary" size="large" loading={submitting} onClick={onSubmit}>
              제출하기
            </Button>
          </Col>
        </Row>
      </Card>
    </Affix>
  );
}