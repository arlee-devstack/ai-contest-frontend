"use client";

import { Button, Popconfirm, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  DEFAULT_PRELIM_QUESTION_POINTS,
  positiveIntegerOr,
  type PrelimQuestion,
} from "./types";
import { richTextToPlainText } from "@/components/editor/htmlContent";

const { Text } = Typography;

interface Props {
  questions: PrelimQuestion[];
  onAdd: () => void;
  onEdit: (question: PrelimQuestion) => void;
  onDelete: (questionId: string) => void;
  onMoveUp: (questionId: string) => void;
  onMoveDown: (questionId: string) => void;
}

export default function PrelimQuestionList({
  questions,
  onAdd,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: Props) {
  const columns: ColumnsType<PrelimQuestion> = [
    {
      title: "순서",
      dataIndex: "order_no",
      key: "order_no",
      width: 72,
      render: (value) => <Tag>{value}</Tag>,
    },
    {
      title: "문제 내용",
      dataIndex: "question_text",
      key: "question_text",
      ellipsis: true,
      render: (value: string) => {
        const summary = richTextToPlainText(value);
        return (
          <Text
            ellipsis={{ tooltip: summary }}
            style={{ display: "block", maxWidth: "100%" }}
          >
            {summary}
          </Text>
        );
      },
    },
    {
      title: "배점",
      dataIndex: "points",
      key: "points",
      width: 90,
      render: (value) => positiveIntegerOr(value, DEFAULT_PRELIM_QUESTION_POINTS) + "점",
    },
    {
      title: "정답",
      key: "correct",
      width: 150,
      render: (_, record) => {
        const correctIndexes = record.choices
          .map((choice, index) => (choice.is_correct ? index + 1 : null))
          .filter((choiceNumber): choiceNumber is number => choiceNumber !== null);

        if (correctIndexes.length === 0) {
          return <Tag color="red">미지정</Tag>;
        }

        return (
          <Space size={4} wrap>
            {correctIndexes.map((choiceNumber) => (
              <Tag key={choiceNumber} color="blue">
                {choiceNumber}번
              </Tag>
            ))}
          </Space>
        );
      },
    },
    {
      title: "액션",
      key: "actions",
      width: 172,
      render: (_, record, index) => (
        <Space size={[6, 6]} wrap>
          <Button size="small" onClick={() => onEdit(record)}>
            수정
          </Button>

          <Popconfirm
            title="이 문항을 삭제할까요?"
            onConfirm={() => onDelete(record.id)}
          >
            <Button size="small" danger>
              삭제
            </Button>
          </Popconfirm>

          <Button
            size="small"
            disabled={index === 0}
            onClick={() => onMoveUp(record.id)}
          >
            위로
          </Button>

          <Button
            size="small"
            disabled={index === questions.length - 1}
            onClick={() => onMoveDown(record.id)}
          >
            아래로
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Space>
          <Text strong>문항 목록</Text>
          <Text type="secondary">
            총점 {questions.reduce(
              (sum, question) =>
                sum + positiveIntegerOr(question.points, DEFAULT_PRELIM_QUESTION_POINTS),
              0
            )}점
          </Text>
        </Space>
        <Button type="primary" onClick={onAdd}>
          문항 추가
        </Button>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={questions}
        pagination={false}
        tableLayout="fixed"
        scroll={{ x: 760 }}
        locale={{ emptyText: "아직 등록된 문항이 없습니다." }}
      />
    </Space>
  );
}
