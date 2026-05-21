"use client";

import { Button, Card, Space, Tag, Typography } from "antd";
import type { PrelimQuiz, QuizStatus } from "./types";

const { Text, Title } = Typography;

interface Props {
  quizTypeLabel: string;
  quiz: PrelimQuiz | null;
  onClickCreate: () => void;
  onClickEdit: () => void;
}

function getStatusMeta(status: QuizStatus | "NOT_CREATED") {
  switch (status) {
    case "COMPLETED":
      return { color: "green", label: "작성 완료" };
    case "DRAFT":
      return { color: "orange", label: "작성 중" };
    case "NOT_CREATED":
    default:
      return { color: "default", label: "미생성" };
  }
}

export default function PrelimQuizCard({
  quizTypeLabel,
  quiz,
  onClickCreate,
  onClickEdit,
}: Props) {
  const status = getStatusMeta(quiz?.status ?? "NOT_CREATED");

  return (
    <Card
      title={<Title level={5} style={{ margin: 0 }}>{quizTypeLabel}</Title>}
      extra={<Tag color={status.color}>{status.label}</Tag>}
      style={{ height: "100%" }}
    >
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <div>
          <Text type="secondary">퀴즈 제목</Text>
          <div>
            <Text strong>{quiz?.title || "-"}</Text>
          </div>
        </div>

        <div>
          <Text type="secondary">문항 수</Text>
          <div>
            <Text>{quiz?.questions?.length ?? 0}개</Text>
          </div>
        </div>

        <div>
          <Text type="secondary">마지막 수정일</Text>
          <div>
            <Text>{quiz?.updatedAt || "-"}</Text>
          </div>
        </div>

        <div>
          <Text type="secondary">설명</Text>
          <div>
            <Text ellipsis={{ tooltip: quiz?.description || "-" }}>
              {quiz?.description || "-"}
            </Text>
          </div>
        </div>

        <div style={{ paddingTop: 8 }}>
          {quiz ? (
            <Button type="primary" block onClick={onClickEdit}>
              {quizTypeLabel} 수정
            </Button>
          ) : (
            <Button block onClick={onClickCreate}>
              {quizTypeLabel} 생성
            </Button>
          )}
        </div>
      </Space>
    </Card>
  );
}