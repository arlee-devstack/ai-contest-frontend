"use client";

import { Card, Col, Row, Button, Typography, Space, Tag, message } from "antd";
import { useRouter } from "next/navigation";
import { usePrelimQuizAccess } from "@/lib/queries/usePrelimQuizAccess";
import { getApiErrorMessage, isPeriodError } from "@/lib/api/errors";
import {
  DEFAULT_STUDENT_QUIZ_DURATION_SECONDS,
  type QuizType,
  type StudentPrelimQuizAccess,
} from "./types";

const { Title, Paragraph, Text } = Typography;

interface Props {
  contestId: string;
  disabled?: boolean;
  disabledMessage?: string;
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return remainder === 0 ? minutes + "분" : minutes + "분 " + remainder + "초";
}

const reasonTextMap: Record<string, string> = {
  ONLY_TEAM_LEADER: "팀장만 응시할 수 있습니다.",
  QUIZ_NOT_FOUND: "해당 퀴즈가 존재하지 않습니다.",
  QUIZ_INACTIVE: "현재 비활성화된 퀴즈입니다.",
  ALREADY_STARTED_OR_SUBMITTED: "이미 시작했거나 제출한 예선 퀴즈입니다.",
  ALREADY_SUBMITTED: "이미 제출한 예선 퀴즈입니다.",
};

function QuizTypeCard({
  type,
  access,
  error,
  loading,
  disabled,
  disabledMessage,
  onClick,
}: {
  type: QuizType;
  access?: StudentPrelimQuizAccess;
  error?: unknown;
  loading: boolean;
  disabled?: boolean;
  disabledMessage?: string;
  onClick: (type: QuizType) => void;
}) {
  return (
    <Card style={{ height: "100%" }}>
      <Space orientation="vertical" size={14} style={{ width: "100%" }}>
        <Space align="center">
          <Title level={4} style={{ margin: 0 }}>
            {type} 퀴즈
          </Title>
          <Tag color={type === "AI" ? "blue" : "purple"}>{type}</Tag>
        </Space>

        <Paragraph style={{ marginBottom: 0, minHeight: 44 }}>
          {access?.description || `${type} 관련 예선 문제를 풉니다.`}
        </Paragraph>

        <Text type="secondary">
          제한시간: {formatDuration(access?.duration_seconds ?? DEFAULT_STUDENT_QUIZ_DURATION_SECONDS)}
        </Text>

        {error && isPeriodError(error) ? (
          <Text type="danger">
            {getApiErrorMessage(error, "현재 예선 퀴즈 접근 기간이 아닙니다.")}
          </Text>
        ) : disabled && disabledMessage ? (
          <Text type="danger">{disabledMessage}</Text>
        ) : access?.can_access === false ? (
          <Text type="danger">
            {access.reason ? reasonTextMap[access.reason] ?? access.reason : "접근 불가"}
          </Text>
        ) : null}

        <Button
          type="primary"
          size="large"
          block
          loading={loading}
          disabled={!!error || disabled || !access?.can_access}
          onClick={() => onClick(type)}
        >
          {type} 문제 풀기
        </Button>
      </Space>
    </Card>
  );
}

export default function PrelimQuizTypeSelect({
  contestId,
  disabled,
  disabledMessage,
}: Props) {
  const router = useRouter();

  const aiAccess = usePrelimQuizAccess(contestId, "AI");
  const spaceAccess = usePrelimQuizAccess(contestId, "SPACE");

  const handleMove = async (quizType: QuizType) => {
    try {
      router.push(`/contests/${contestId}/prelim/quiz/${quizType.toLowerCase()}`);
    } catch {
      message.error("퀴즈 페이지로 이동하지 못했습니다.");
    }
  };

  return (
    <Card variant="borderless">
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <Title level={4} style={{ margin: 0 }}>
          퀴즈 선택
        </Title>

        <Paragraph style={{ marginBottom: 0 }}>
          아래에서 응시할 퀴즈를 선택하세요.
        </Paragraph>

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <QuizTypeCard
              type="AI"
              access={aiAccess.data}
              error={aiAccess.error}
              loading={aiAccess.isLoading}
              disabled={disabled}
              disabledMessage={disabledMessage}
              onClick={handleMove}
            />
          </Col>

          <Col xs={24} md={12}>
            <QuizTypeCard
              type="SPACE"
              access={spaceAccess.data}
              error={spaceAccess.error}
              loading={spaceAccess.isLoading}
              disabled={disabled}
              disabledMessage={disabledMessage}
              onClick={handleMove}
            />
          </Col>
        </Row>
      </Space>
    </Card>
  );
}
