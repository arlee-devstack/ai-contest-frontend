"use client";

import { Card, Button, Space, Typography } from "antd";
import type { StudentPrelimQuizQuestion } from "./types";

const { Title, Text } = Typography;

export default function PrelimQuizSidebar({
  questions,
  answers,
  activeQuestionId,
  onGoQuestion,
}: {
  questions: StudentPrelimQuizQuestion[];
  answers: Record<number, number[]>;
  activeQuestionId?: number;
  onGoQuestion: (questionId: number) => void;
}) {
  return (
    <Card>
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <Title level={5} style={{ margin: 0 }}>
          문제 이동
        </Title>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {questions.map((q) => {
            const answered = (answers[q.id]?.length ?? 0) > 0;
            const active = q.id === activeQuestionId;

            return (
              <Button
                key={q.id}
                type={active ? "primary" : "default"}
                aria-current={active ? "step" : undefined}
                style={
                  !active && answered
                    ? { borderColor: "#1677ff", color: "#1677ff" }
                    : undefined
                }
                onClick={() => onGoQuestion(q.id)}
              >
                {q.order_no}
              </Button>
            );
          })}
        </div>

        <Text type="secondary">
          채워진 버튼은 현재 문제이며, 파란색 테두리는 응답 완료된 문제입니다.
        </Text>
      </Space>
    </Card>
  );
}