"use client";

import React, { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import { createSubmission } from "@/lib/api/submission";
import type { SubmissionHistoryItem } from "@/lib/api/submission";
import { showApiError } from "@/lib/api/errors";
import type { FinalParticipation, SubmissionRow } from "./types";
import { mapSubmissionRows } from "./utils";

const { Paragraph: AntParagraph } = Typography;

type Props = {
  contestId: number;
  participation?: FinalParticipation | null;
  submissionHistory: SubmissionHistoryItem[];
  submissionHistoryFetching: boolean;
  refetchSubmissionHistory: () => Promise<unknown>;
  todayCount: number;
  latestScore: number | null;
  activeSubmissionExists: boolean;
  dailyLimit: number;
  resetTime: string;
  disabled?: boolean;
  disabledMessage?: string;
};

export default function FinalSubmitTab({
  contestId,
  participation,
  submissionHistory,
  submissionHistoryFetching,
  refetchSubmissionHistory,
  todayCount,
  latestScore,
  activeSubmissionExists,
  dailyLimit,
  resetTime,
  disabled,
  disabledMessage,
}: Props) {
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  const submissions: SubmissionRow[] = mapSubmissionRows(submissionHistory);

  const onSubmit = async (): Promise<void> => {
    if (disabled) {
      message.warning(disabledMessage ?? "현재 제출할 수 없습니다.");
      return;
    }

    if (!participation?.participating || !participation?.team_id) {
      message.error("참가 팀 정보가 없습니다.");
      return;
    }

    if (todayCount >= dailyLimit) {
      message.error("오늘 제출 가능 횟수를 초과했습니다.");
      return;
    }

    if (activeSubmissionExists) {
      message.warning("현재 처리 중인 제출이 있습니다. 완료 후 다시 제출하세요.");
      return;
    }

    try {
      setSubmitLoading(true);
      setSubmitSuccess(false);
      setSubmitMessage("");

      const result = await createSubmission({
        contestId,
        teamId: participation.team_id,
      });

      const successMsg =
        result?.message || "제출 요청이 정상적으로 완료되었습니다.";

      setSubmitSuccess(true);
      setSubmitMessage(successMsg);

      message.success(successMsg);

      await refetchSubmissionHistory();
    } catch (error: unknown) {
      setSubmitSuccess(false);
      setSubmitMessage(error instanceof Error ? error.message : "제출에 실패했습니다.");

      showApiError(message, error, "제출에 실패했습니다.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const submissionColumns = [
    { title: "Submission ID", dataIndex: "id", key: "id" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (s: SubmissionRow["status"]) => {
        const color = s === "SCORED" ? "green" : s === "EVALUATING" ? "blue" : "red";
        return <Tag color={color}>{s}</Tag>;
      },
    },
    {
      title: "Score",
      dataIndex: "score",
      key: "score",
      render: (v: number) => (typeof v === "number" ? v : "-"),
    },
    { title: "Created", dataIndex: "createdAt", key: "createdAt" },
  ];

  return (
    <Spin spinning={submitLoading} description="제출 처리 중입니다...">
      <Space orientation="vertical" style={{ width: "100%" }} size="large">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 12,
          }}
        >
          <Card size="small" title="내 제출 현황">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>
                오늘 제출 횟수: <b>{todayCount}</b> / {dailyLimit}
              </li>
              <li>
                최근 점수: <b>{latestScore ?? "-"}</b>
              </li>
            </ul>
          </Card>

          <Card size="small" title="제출 규칙">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>하루 최대 {dailyLimit}회 제출 가능</li>
              <li>초기화 시각: {resetTime}</li>
              <li>업로드가 아니라 팀 노트북 작업 경로 기준 제출</li>
              <li>제출 후 평가 완료까지 시간이 걸릴 수 있음</li>
            </ul>
          </Card>
        </div>

        {submitLoading && (
          <Alert
            type="info"
            showIcon
            message="제출 진행 중"
            description="현재 제출 요청을 처리하고 있습니다. 잠시만 기다려주세요."
          />
        )}

        {submitSuccess && !submitLoading && (
          <Alert
            type="success"
            showIcon
            message="제출 완료"
            description={submitMessage || "제출 요청이 정상적으로 완료되었습니다."}
          />
        )}

        {disabled && disabledMessage ? (
          <Alert type="warning" showIcon message={disabledMessage} />
        ) : null}

        <Card size="small" title="제출">
          <Space orientation="vertical" style={{ width: "100%" }} size="middle">
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label="contest id">{contestId}</Descriptions.Item>
              <Descriptions.Item label="team id">
                {participation?.team_id ?? "-"}
              </Descriptions.Item>
              <Descriptions.Item label="namespace">
                {participation?.team_id ? `c${contestId}_t${participation.team_id}` : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="notebook">
                {participation?.team_id ? `c${contestId}_t${participation.team_id}` : "-"}
              </Descriptions.Item>
            </Descriptions>

            <Alert
              type="info"
              showIcon
              message="제출 방식 안내"
              description="파일 업로드 방식이 아니라 현재 팀의 Notebook 작업 경로를 기준으로 서버가 제출을 생성합니다."
            />

            <Button
              type="primary"
              size="large"
              onClick={onSubmit}
              loading={submitLoading}
              disabled={
                !participation?.participating ||
                !participation?.team_id ||
                disabled ||
                todayCount >= dailyLimit ||
                activeSubmissionExists
              }
            >
              제출
            </Button>
          </Space>
        </Card>

        <Card
          size="small"
          title="제출 기록"
          extra={
            <Button onClick={() => refetchSubmissionHistory()} loading={submissionHistoryFetching}>
              새로고침
            </Button>
          }
        >
          <Table columns={submissionColumns} dataSource={submissions} pagination={false} />
        </Card>

        <AntParagraph type="secondary" style={{ margin: 0 }}>
          contest_id: {contestId}
        </AntParagraph>
      </Space>
    </Spin>
  );
}
