"use client";

import { Card, Button, Space, Typography } from "antd";
import type { StudentPrelimQuizQuestion } from "./types";

const { Title, Text } = Typography;

export default function PrelimQuizSidebar({
  questions,
  answers,
  onGoQuestion,
}: {
  questions: StudentPrelimQuizQuestion[];
  answers: Record<number, number[]>;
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

            return (
              <Button
                key={q.id}
                type={answered ? "primary" : "default"}
                onClick={() => onGoQuestion(q.id)}
              >
                {q.order_no}
              </Button>
            );
          })}
        </div>

        <Text type="secondary">
          파란색 버튼은 응답 완료된 문제입니다.
        </Text>
      </Space>
    </Card>
  );
}