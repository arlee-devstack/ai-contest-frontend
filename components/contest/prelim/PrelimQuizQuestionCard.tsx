"use client";

import { Card, Checkbox, Image, Space, Typography } from "antd";
import MathContent from "@/components/math/MathContent";
import RichMathContent from "@/components/math/RichMathContent";
import {
  DEFAULT_STUDENT_QUESTION_POINTS,
  type StudentPrelimQuizQuestion,
} from "./types";

const { Text, Paragraph } = Typography;

export default function PrelimQuizQuestionCard({
  question,
  selectedChoiceIds,
  saving,
  onSelect,
}: {
  question: StudentPrelimQuizQuestion;
  selectedChoiceIds?: number[];
  saving?: boolean;
  onSelect: (questionId: number, choiceIds: number[]) => void;
}) {
  return (
    <Card>
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <Paragraph strong style={{ marginBottom: 0 }}>
          {question.order_no}.
          <Text type="secondary" style={{ marginLeft: 8 }}>
            {question.points ?? DEFAULT_STUDENT_QUESTION_POINTS}점
          </Text>
        </Paragraph>

        <RichMathContent
          content={question.question_text}
          className="prelim-question-content"
        />

        {question.image_url && (
          <Image
            alt="문제 이미지"
            src={question.image_url}
            style={{ maxHeight: 360, objectFit: "contain" }}
          />
        )}

        <Checkbox.Group
          value={selectedChoiceIds}
          disabled={saving}
          style={{ width: "100%" }}
          onChange={(checkedValues) =>
            onSelect(question.id, checkedValues.map(Number))
          }
        >
          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
            {question.choices.map((choice) => (
              <Checkbox key={choice.id} value={choice.id}>
                {choice.order_no}. <MathContent>{choice.choice_text}</MathContent>
              </Checkbox>
            ))}
          </Space>
        </Checkbox.Group>

        <Text type="secondary">
          {saving
            ? "답안을 확정하는 중..."
            : selectedChoiceIds?.length
              ? "선택됨"
              : "선지를 선택해 주세요."}
        </Text>
      </Space>
    </Card>
  );
}
