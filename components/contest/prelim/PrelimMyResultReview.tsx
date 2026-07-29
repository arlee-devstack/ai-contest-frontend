"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Image,
  Row,
  Segmented,
  Skeleton,
  Space,
  Statistic,
  Tag,
  Typography,
} from "antd";
import { usePrelimMyResult } from "@/lib/queries/usePrelimMyResult";
import type {
  PrelimMyResultChoice,
  PrelimMyResultQuestion,
  PrelimMyResultQuiz,
} from "@/lib/api/prelimMyResult.client";
import { formatScore, formatSubmittedAt } from "./prelimLeaderboard.utils";
import RichMathContent from "@/components/math/RichMathContent";
import MathContent from "@/components/math/MathContent";

const { Text } = Typography;

interface Props {
  contestId: number;
  enabled?: boolean;
}

function formatChoiceNumbers(ids: number[], choices: PrelimMyResultChoice[]) {
  if (ids.length === 0) return "-";

  const orderById = new Map(choices.map((choice) => [choice.id, choice.order_no]));
  return ids
    .map((id) => orderById.get(id) ?? id)
    .sort((a, b) => a - b)
    .map((value) => `${value}번`)
    .join(", ");
}

function quizLabel(quiz: PrelimMyResultQuiz) {
  if (quiz.quiz_type === "AI") return "AI 퀴즈";
  if (quiz.quiz_type === "SPACE") return "천문우주 퀴즈";
  return quiz.title;
}

function QuestionNavigator({
  quiz,
  selectedQuestionId,
  onSelectQuestion,
}: {
  quiz: PrelimMyResultQuiz;
  selectedQuestionId: number;
  onSelectQuestion: (questionId: number) => void;
}) {
  return (
    <Space orientation="vertical" size={10} style={{ width: "100%" }}>
      <Space size={8} wrap>
        <Text strong>문항 이동</Text>
        <Tag color="green">정답</Tag>
        <Tag color="red">오답</Tag>
      </Space>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(40px, 1fr))",
          gap: 8,
        }}
      >
        {quiz.questions.map((question) => {
          const selected = question.id === selectedQuestionId;
          const color = question.is_correct ? "#52c41a" : "#ff4d4f";

          return (
            <Button
              key={question.id}
              type={selected ? "primary" : "default"}
              onClick={() => onSelectQuestion(question.id)}
              style={{
                minWidth: 40,
                height: 36,
                borderColor: selected ? undefined : color,
                color: selected ? undefined : color,
              }}
            >
              {question.order_no}
            </Button>
          );
        })}
      </div>
    </Space>
  );
}

function ChoiceReviewList({ question }: { question: PrelimMyResultQuestion }) {
  return (
    <Space orientation="vertical" size={8} style={{ width: "100%" }}>
      {question.choices.map((choice) => (
        <Card key={choice.id} size="small">
          <Space size={8} wrap>
            <Text strong>{choice.order_no}.</Text>
            <Text><MathContent>{choice.choice_text}</MathContent></Text>
            {choice.is_selected && <Tag color="blue">내 선택</Tag>}
            {choice.is_correct && <Tag color="green">정답</Tag>}
          </Space>
        </Card>
      ))}
    </Space>
  );
}

function QuestionDetail({ question }: { question: PrelimMyResultQuestion }) {
  return (
    <Card
      title={
        <Space wrap>
          <Text strong>{question.order_no}번 문항</Text>
          <Tag>{question.points ?? 1}점</Tag>
          <Tag color={question.is_correct ? "green" : "red"}>
            {question.is_correct ? "정답" : "오답"}
          </Tag>
        </Space>
      }
    >
      <Space orientation="vertical" size={18} style={{ width: "100%" }}>
        <Space orientation="vertical" size={10} style={{ width: "100%" }}>
          <Text type="secondary">문제</Text>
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
        </Space>

        <Space size={8} wrap>
          <Tag color={question.is_correct ? "green" : "red"}>
            {question.is_correct ? "정답" : "오답"}
          </Tag>
          <Text type="secondary">
            내 선택: {formatChoiceNumbers(question.selected_choice_ids, question.choices)}
          </Text>
          <Text type="secondary">
            정답: {formatChoiceNumbers(question.correct_choice_ids, question.choices)}
          </Text>
        </Space>

        <ChoiceReviewList question={question} />
      </Space>
    </Card>
  );
}

function ResultContent({ quizzes }: { quizzes: PrelimMyResultQuiz[] }) {
  const [selectedQuizId, setSelectedQuizId] = useState(() => quizzes[0]?.quiz_id ?? 0);
  const selectedQuiz = useMemo(
    () => quizzes.find((quiz) => quiz.quiz_id === selectedQuizId) ?? quizzes[0],
    [quizzes, selectedQuizId]
  );
  const [selectedQuestionId, setSelectedQuestionId] = useState(
    () => selectedQuiz?.questions[0]?.id ?? 0
  );


  if (!selectedQuiz) {
    return (
      <Card>
        <Empty description="제출한 예선 퀴즈 결과가 없습니다." />
      </Card>
    );
  }

  const totalPoints = selectedQuiz.questions.reduce(
    (sum, question) => sum + (
      typeof question.points === "number" && Number.isInteger(question.points) && question.points > 0
        ? question.points
        : 1
    ),
    0
  );

  const selectedQuestion =
    selectedQuiz.questions.find((question) => question.id === selectedQuestionId) ??
    selectedQuiz.questions[0];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Card>
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
          <Segmented
            value={selectedQuiz.quiz_id}
            onChange={(value) => {
              const nextQuizId = Number(value);
              const nextQuiz = quizzes.find((quiz) => quiz.quiz_id === nextQuizId);
              setSelectedQuizId(nextQuizId);
              setSelectedQuestionId(nextQuiz?.questions[0]?.id ?? 0);
            }}
            options={quizzes.map((quiz) => ({
              label: quizLabel(quiz),
              value: quiz.quiz_id,
            }))}
          />

          <Row gutter={[24, 20]} align="top">
            <Col xs={24} xl={10}>
              <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                <Row gutter={[16, 16]}>
                  <Col xs={8}>
                    <Statistic
                      title="점수"
                      value={formatScore(selectedQuiz.score)}
                      suffix={" / " + totalPoints + "점"}
                    />
                  </Col>
                  <Col xs={8}>
                    <Statistic
                      title="정답"
                      value={`${selectedQuiz.correct_count} / ${selectedQuiz.total_count}`}
                    />
                  </Col>
                  <Col xs={8}>
                    <Statistic title="오답" value={selectedQuiz.wrong_count} />
                  </Col>
                </Row>

                <Text type="secondary">
                  제출 시간: {formatSubmittedAt(selectedQuiz.submitted_at)}
                </Text>
              </Space>
            </Col>

            <Col xs={24} xl={14}>
              <QuestionNavigator
                quiz={selectedQuiz}
                selectedQuestionId={selectedQuestion?.id ?? 0}
                onSelectQuestion={setSelectedQuestionId}
              />
            </Col>
          </Row>
        </Space>
      </Card>

      {selectedQuestion ? (
        <QuestionDetail question={selectedQuestion} />
      ) : (
        <Card>
          <Empty description="표시할 문항이 없습니다." />
        </Card>
      )}
    </Space>
  );
}

export default function PrelimMyResultReview({ contestId, enabled = true }: Props) {
  const { data, isLoading, isError, error } = usePrelimMyResult(contestId, enabled);

  if (!enabled) {
    return (
      <Alert
        type="warning"
        showIcon
        message="예선 결과 발표 이후 확인할 수 있습니다."
        description="내 제출 결과 비교는 예선 결과 발표 시각 이후 공개됩니다."
      />
    );
  }

  if (isLoading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="내 예선 제출 결과를 불러오지 못했습니다."
        description={(error as Error)?.message ?? "잠시 후 다시 시도해주세요."}
      />
    );
  }

  if (!data || data.quizzes.length === 0) {
    return (
      <Card>
        <Empty description="제출한 예선 퀴즈 결과가 없습니다." />
      </Card>
    );
  }

  return <ResultContent quizzes={data.quizzes} />;
}
