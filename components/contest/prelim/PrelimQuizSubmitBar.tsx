"use client";

import { Affix, Card, Button, Row, Col, Typography } from "antd";

const { Text } = Typography;

export default function PrelimQuizSubmitBar({
  answeredCount,
  totalCount,
  submitting,
  disabled,
  onSubmit,
}: {
  answeredCount: number;
  totalCount: number;
  submitting?: boolean;
  disabled?: boolean;
  onSubmit: () => void;
}) {
  return (
    <Affix offsetBottom={16}>
      <Card>
        <Row justify="space-between" align="middle">
          <Col>
            <div>
              <Text>
                답변 완료: {answeredCount} / {totalCount}
              </Text>
              {answeredCount < totalCount ? (
                <div>
                  <Text type="secondary">
                    모든 문항에 답해야 제출할 수 있습니다.
                  </Text>
                </div>
              ) : null}
            </div>
          </Col>

          <Col>
            <Button
              type="primary"
              size="large"
              loading={submitting}
              disabled={disabled}
              onClick={onSubmit}
            >
              제출하기
            </Button>
          </Col>
        </Row>
      </Card>
    </Affix>
  );
}
