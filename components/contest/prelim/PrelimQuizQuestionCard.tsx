"use client";

import { Card, Radio, Space, Typography } from "antd";
import type { StudentPrelimQuizQuestion } from "./types";

const { Text, Paragraph } = Typography;

export default function PrelimQuizQuestionCard({
  question,
  selectedChoiceId,
  saving,
  onSelect,
}: {
  question: StudentPrelimQuizQuestion;
  selectedChoiceId?: number;
  saving?: boolean;
  onSelect: (questionId: number, choiceId: number) => void;
}) {
  return (
    <Card>
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <Paragraph strong style={{ marginBottom: 0 }}>
          {question.order_no}. {question.question_text}
        </Paragraph>

        <Radio.Group
          value={selectedChoiceId}
          style={{ width: "100%" }}
          onChange={(e) => onSelect(question.id, e.target.value)}
        >
          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
            {question.choices.map((choice) => (
              <Radio key={choice.id} value={choice.id}>
                {choice.order_no}. {choice.choice_text}
              </Radio>
            ))}
          </Space>
        </Radio.Group>

        <Text type="secondary">
          {saving ? "저장 중..." : selectedChoiceId ? "저장됨" : "미응답"}
        </Text>
      </Space>
    </Card>
  );
}