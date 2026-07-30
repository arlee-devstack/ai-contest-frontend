"use client";

import { Button, Card, Space, Typography } from "antd";
import type { StudentPrelimQuestionProgress } from "./types";

const { Title, Text } = Typography;

export default function PrelimQuizSidebar({
  progress,
  activeQuestionIndex,
  loading,
  onGoQuestion,
}: {
  progress: StudentPrelimQuestionProgress[];
  activeQuestionIndex: number;
  loading?: boolean;
  onGoQuestion: (questionIndex: number) => void;
}) {
  return (
    <Card>
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <Title level={5} style={{ margin: 0 }}>
          문항 이동
        </Title>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {progress.map((question) => {
            const active = question.index === activeQuestionIndex;
            return (
              <Button
                key={question.index}
                type={active ? "primary" : "default"}
                aria-current={active ? "step" : undefined}
                disabled={loading}
                style={
                  !active && question.answered
                    ? { borderColor: "#1677ff", color: "#1677ff" }
                    : undefined
                }
                onClick={() => onGoQuestion(question.index)}
              >
                {question.order_no}
              </Button>
            );
          })}
        </div>

        <Text type="secondary">
          파란색 테두리는 답변한 문항입니다.
        </Text>
      </Space>
    </Card>
  );
}
