"use client";

import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Modal,
  Row,
  Segmented,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { DownloadOutlined, ReloadOutlined } from "@ant-design/icons";
import { Column } from "@ant-design/charts";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deletePrelimQuizSubmission,
  downloadPrelimQuizCsv,
  downloadPrelimScoresExcel,
  getPrelimQuizAnalytics,
  type PrelimQuizCsvType,
} from "@/lib/api/prelim.client";
import { ApiError } from "@/lib/api/apiFetch.client";
import { getApiErrorMessage, showApiError } from "@/lib/api/errors";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import {
  DEFAULT_PRELIM_QUESTION_POINTS,
  positiveIntegerOr,
  type PrelimQuiz,
  PrelimQuizAnalytics,
  PrelimQuizAnalyticsQuestion,
  PrelimQuizAnalyticsSubmission,
  PrelimQuizKind,
} from "./types";

const { Text } = Typography;

type Props = {
  contestId: number;
  quizzes: Record<PrelimQuizKind, PrelimQuiz | null>;
};

const KIND_LABEL: Record<PrelimQuizKind, string> = {
  AI: "AI 퀴즈",
  AEROSPACE: "천문우주 퀴즈",
};

type PrelimDownloadType = PrelimQuizCsvType | "prelim-scores";

function formatPercent(value: number | null | undefined) {
  return Math.round((value ?? 0) * 1000) / 10;
}

function formatNumber(value: number | null | undefined, digits = 1) {
  if (value == null) return "-";
  return Number.isInteger(value) ? String(value) : value.toFixed(digits);
}

function formatDuration(seconds: number | null | undefined) {
  if (seconds == null) return "-";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return mins > 0 ? `${mins}분 ${secs}초` : `${secs}초`;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR");
}

function getScoreText(
  submission: PrelimQuizAnalyticsSubmission,
  totalPoints: number
) {
  if (submission.score == null) return "미채점";
  return formatNumber(submission.score, 1) + " / " + totalPoints;
}

export default function PrelimQuizAnalyticsPanel({ contestId, quizzes }: Props) {
  const availableKinds = useMemo(
    () => (Object.keys(quizzes) as PrelimQuizKind[]).filter((kind) => quizzes[kind]?.id),
    [quizzes]
  );
  const [selectedKind, setSelectedKind] = useState<PrelimQuizKind>("AI");
  const [analytics, setAnalytics] = useState<PrelimQuizAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadingType, setDownloadingType] =
    useState<PrelimDownloadType | null>(null);
  const [selectedSubmission, setSelectedSubmission] =
    useState<PrelimQuizAnalyticsSubmission | null>(null);
  const [submissionToDelete, setSubmissionToDelete] =
    useState<PrelimQuizAnalyticsSubmission | null>(null);
  const [deletingSubmissionId, setDeletingSubmissionId] =
    useState<number | null>(null);
  const submissionPagination = useUrlPagination({
    pageParam: "prelimSubmissionPage",
    pageSizeParam: "prelimSubmissionPageSize",
  });
  const answerPagination = useUrlPagination({
    pageParam: "prelimAnswerPage",
    pageSizeParam: "prelimAnswerPageSize",
  });
  const submissionPage = submissionPagination.page;
  const submissionPageSize = submissionPagination.pageSize;
  const setSubmissionPagination = submissionPagination.setPagination;

  const selectedQuiz = quizzes[selectedKind];
  const totalPoints = useMemo(
    () =>
      selectedQuiz?.questions.reduce(
        (sum, question) =>
          sum + positiveIntegerOr(question.points, DEFAULT_PRELIM_QUESTION_POINTS),
        0
      ) ?? 0,
    [selectedQuiz]
  );
  const questionById = useMemo(() => {
    const map = new Map<number, PrelimQuizAnalyticsQuestion>();
    analytics?.questions.forEach((question) => map.set(question.question_id, question));
    return map;
  }, [analytics?.questions]);
  const questionChartData = useMemo(() => {
    return (analytics?.questions ?? []).map((question) => {
      const correctOrderNos = question.choices
        .filter((choice) =>
          question.correct_choice_ids.includes(choice.choice_id) || choice.is_correct
        )
        .map((choice) => choice.order_no)
        .sort((a, b) => a - b);

      return {
        questionLabel: `${question.order_no}번`,
        correctRate: formatPercent(question.correct_rate),
        correctAnswer: correctOrderNos.length > 0 ? `${correctOrderNos.join(", ")}번` : "-",
        correctCount: question.correct_count,
        incorrectCount: question.incorrect_count,
        unansweredCount: question.unanswered_count,
      };
    });
  }, [analytics?.questions]);
  const questionChartWidth = Math.max(520, questionChartData.length * 72);

  useEffect(() => {
    if (!availableKinds.length) return;
    if (!availableKinds.includes(selectedKind)) setSelectedKind(availableKinds[0]);
  }, [availableKinds, selectedKind]);

  const loadAnalytics = useCallback(async () => {
    if (!selectedQuiz?.id) {
      setAnalytics(null);
      return;
    }

    setLoading(true);
    try {
      const data = await getPrelimQuizAnalytics(contestId, selectedQuiz.id);
      setAnalytics(data);
      return data;
    } catch (error) {
      message.error(error instanceof Error ? error.message : "예선 통계를 불러오지 못했습니다.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [contestId, selectedQuiz?.id]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    setSelectedSubmission(null);
    setSubmissionToDelete(null);
  }, [selectedKind]);

  const adjustSubmissionPage = (submissionCount: number) => {
    const lastPage = Math.max(1, Math.ceil(submissionCount / submissionPageSize));
    if (submissionPage > lastPage) {
      setSubmissionPagination(lastPage, submissionPageSize);
    }
  };

  const handleDeleteSubmission = async () => {
    if (!submissionToDelete || !selectedQuiz?.id || deletingSubmissionId !== null) {
      return;
    }

    const submissionId = submissionToDelete.submission_id;
    setDeletingSubmissionId(submissionId);

    try {
      await deletePrelimQuizSubmission(contestId, selectedQuiz.id, submissionId);
      setSubmissionToDelete(null);
      if (selectedSubmission?.submission_id === submissionId) {
        setSelectedSubmission(null);
      }

      const refreshed = await loadAnalytics();
      adjustSubmissionPage(refreshed?.submissions.length ?? 0);
      message.success(
        "예선 퀴즈 제출을 삭제했습니다. 해당 참가자는 다시 응시할 수 있습니다."
      );
    } catch (error) {
      const status = (error as { status?: number }).status;

      if (status === 404) {
        message.warning(
          "이미 삭제되었거나 찾을 수 없는 제출입니다. 목록을 새로고침했습니다."
        );
        setSubmissionToDelete(null);
        const refreshed = await loadAnalytics();
        adjustSubmissionPage(refreshed?.submissions.length ?? 0);
      } else {
        showApiError(
          message,
          error,
          getApiErrorMessage(error, "예선 퀴즈 제출 삭제에 실패했습니다.")
        );
      }
    } finally {
      setDeletingSubmissionId(null);
    }
  };

  const handleDownloadCsv = async (type: PrelimQuizCsvType) => {
    if (!selectedQuiz?.id || downloadingType !== null) return;

    setDownloadingType(type);
    try {
      await downloadPrelimQuizCsv(contestId, selectedQuiz.id, type);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      const errorMessage =
        status === 401
          ? "로그인이 만료되었습니다. 다시 로그인해 주세요."
          : status === 403
            ? "관리자 권한이 없습니다."
            : status === 404
              ? "대회 또는 퀴즈를 찾을 수 없습니다."
              : "CSV 파일을 다운로드하지 못했습니다.";
      message.error(errorMessage);
    } finally {
      setDownloadingType(null);
    }
  };

  const handleDownloadPrelimScores = async () => {
    if (downloadingType !== null) return;

    setDownloadingType("prelim-scores");
    try {
      await downloadPrelimScoresExcel(contestId);
    } catch {
      message.error("예선 점수 Excel을 다운로드하지 못했습니다.");
    } finally {
      setDownloadingType(null);
    }
  };

  const getChoiceOrderText = useCallback(
    (questionId: number, choiceIds: number[]) => {
      if (choiceIds.length === 0) return "미응답";

      const question = questionById.get(questionId);
      if (!question) return choiceIds.join(", ");

      const orderNos = choiceIds
        .map((choiceId) => question.choices.find((choice) => choice.choice_id === choiceId)?.order_no)
        .filter((orderNo): orderNo is number => typeof orderNo === "number")
        .sort((a, b) => a - b);

      return orderNos.length > 0 ? `${orderNos.join(", ")}번` : choiceIds.join(", ");
    },
    [questionById]
  );

  const submissionColumns: ColumnsType<PrelimQuizAnalyticsSubmission> = [
    {
      title: "팀",
      key: "team",
      width: 180,
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Typography.Link
            strong
            onClick={(event) => {
              event.stopPropagation();
              setSelectedSubmission(row);
            }}
          >
            {row.team_name}
          </Typography.Link>
          <Text type="secondary">#{row.team_id}</Text>
        </Space>
      ),
    },
    {
      title: "제출자",
      key: "user",
      width: 220,
      render: (_, row) => (
        <Space orientation="vertical" size={0}>
          <Text>{row.user_name}</Text>
          <Text type="secondary">{row.user_email}</Text>
        </Space>
      ),
    },
    {
      title: "상태",
      dataIndex: "status",
      width: 130,
      render: (value: string) => <Tag color={value === "SUBMITTED" ? "blue" : "gold"}>{value}</Tag>,
    },
    { title: "점수", key: "score", width: 120, render: (_, row) => getScoreText(row, totalPoints) },
    { title: "소요 시간", dataIndex: "duration_seconds", width: 130, render: formatDuration },
    { title: "제출 시각", dataIndex: "submitted_at", width: 190, render: formatDateTime },
    {
      title: "관리",
      key: "actions",
      width: 120,
      fixed: "right",
      render: (_, row) => (
        <Button
          danger
          size="small"
          loading={deletingSubmissionId === row.submission_id}
          disabled={submissionToDelete !== null || deletingSubmissionId !== null}
          onClick={(event) => {
            event.stopPropagation();
            setSubmissionToDelete(row);
          }}
        >
          제출 삭제
        </Button>
      ),
    },
  ];

  return (
    <>
      <Card
      title="예선 정답 제출 현황"
      extra={
        <Button icon={<ReloadOutlined />} onClick={() => void loadAnalytics()} loading={loading}>
          새로고침
        </Button>
      }
      style={{ marginTop: 16 }}
    >
      {availableKinds.length === 0 ? (
        <Empty description="생성된 예선 퀴즈가 없습니다." />
      ) : (
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <Segmented
              value={selectedKind}
              disabled={submissionToDelete !== null || deletingSubmissionId !== null}
              onChange={(value) => {
                const nextKind = value as PrelimQuizKind;
                if (nextKind === selectedKind) return;
                setSubmissionPagination(1, submissionPageSize);
                setSelectedKind(nextKind);
              }}
              options={availableKinds.map((kind) => ({ label: KIND_LABEL[kind], value: kind }))}
            />

            <Space wrap>
              <Button
                icon={<DownloadOutlined />}
                loading={downloadingType === "student-answers"}
                disabled={!selectedQuiz?.id || downloadingType !== null}
                onClick={() => void handleDownloadCsv("student-answers")}
              >
                학생 답안 CSV 다운로드
              </Button>
              <Button
                icon={<DownloadOutlined />}
                loading={downloadingType === "correct-answers"}
                disabled={!selectedQuiz?.id || downloadingType !== null}
                onClick={() => void handleDownloadCsv("correct-answers")}
              >
                실제 정답 CSV 다운로드
              </Button>
              <Button
                icon={<DownloadOutlined />}
                loading={downloadingType === "prelim-scores"}
                disabled={downloadingType !== null}
                onClick={() => void handleDownloadPrelimScores()}
              >
                예선 점수 Excel
              </Button>
            </Space>
          </div>

          {!analytics ? (
            <Alert type="info" showIcon message="선택한 퀴즈의 제출 통계를 불러오는 중입니다." />
          ) : (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                  <Card size="small">
                    <Statistic title="제출 수" value={analytics.submission_count} />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card size="small">
                    <Statistic title="채점 완료" value={analytics.graded_submission_count} />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card size="small">
                    <Statistic title="평균 정답" value={formatNumber(analytics.average_correct_count)} suffix={` / ${analytics.total_questions}`} />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card size="small">
                    <Statistic title="평균 소요 시간" value={formatDuration(analytics.average_duration_seconds)} />
                  </Card>
                </Col>
              </Row>

              <Card size="small" title="문항별 정답률 그래프">
                <div style={{ overflowX: "auto", paddingBottom: 8 }}>
                  <div style={{ minWidth: questionChartWidth }}>
                    <Column
                      data={questionChartData}
                      height={340}
                      xField="questionLabel"
                      yField="correctRate"
                      scale={{
                        y: { domain: [0, 100] },
                      }}
                      axis={{
                        x: { title: false, labelAutoHide: false },
                        y: { title: "정답률(%)" },
                      }}
                      label={{
                        text: (item: { correctRate: number; correctAnswer: string }) =>
                          `${item.correctRate}%\n${item.correctAnswer}`,
                        position: "inside",
                        style: { fill: "#ffffff", fontWeight: 700, fontSize: 12 },
                      }}
                      tooltip={{
                        title: (item: { questionLabel: string }) => item.questionLabel,
                        items: [
                          { field: "correctRate", name: "정답률", valueFormatter: (value: number) => `${value}%` },
                          { field: "correctAnswer", name: "정답" },
                          { field: "correctCount", name: "정답 수" },
                          { field: "incorrectCount", name: "오답 수" },
                          { field: "unansweredCount", name: "미응답 수" },
                        ],
                      }}
                      style={{
                        fill: "#004190",
                        maxWidth: 32,
                        radiusTopLeft: 4,
                        radiusTopRight: 4,
                      }}
                    />
                  </div>
                </div>
              </Card>

              <Card size="small" title="팀별 제출 목록">
                <Table
                  rowKey="submission_id"
                  columns={submissionColumns}
                  dataSource={analytics.submissions}
                  loading={loading}
                  pagination={{
                    current: submissionPage,
                    pageSize: submissionPageSize,
                    showSizeChanger: true,
                    onChange: (page, pageSize) => {
                      setSubmissionPagination(page, pageSize);
                    },
                  }}
                  scroll={{ x: 1100 }}
                  onRow={(record) => ({
                    style: { cursor: "pointer" },
                    onClick: () => setSelectedSubmission(record),
                  })}
                />
              </Card>
            </>
          )}
        </Space>
      )}
      </Card>

      <Modal
        title={
          selectedSubmission
            ? `${selectedSubmission.team_name} 제출 답안`
            : "제출 답안"
        }
        open={!!selectedSubmission}
        onCancel={() => setSelectedSubmission(null)}
        footer={null}
        width={820}
        destroyOnHidden
      >
        {selectedSubmission ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <Space size={8} wrap>
              <Tag color="blue">{selectedSubmission.status}</Tag>
              <Text>{selectedSubmission.user_name}</Text>
              <Text type="secondary">{selectedSubmission.user_email}</Text>
              <Text type="secondary">점수 {getScoreText(selectedSubmission, totalPoints)}</Text>
              <Text type="secondary">소요 시간 {formatDuration(selectedSubmission.duration_seconds)}</Text>
            </Space>

            <Table
              rowKey={(answer) => `${selectedSubmission.submission_id}-${answer.question_id}`}
              size="small"
              pagination={{
                current: answerPagination.page,
                pageSize: answerPagination.pageSize,
                showSizeChanger: true,
                pageSizeOptions: [10, 20, 50],
                onChange: answerPagination.setPagination,
              }}
              dataSource={[...selectedSubmission.answers].sort((a, b) => a.order_no - b.order_no)}
              columns={[
                {
                  title: "문항",
                  dataIndex: "order_no",
                  width: 80,
                  render: (value: number) => <Text strong>{value}번</Text>,
                },
                {
                  title: "선택 답안",
                  key: "selected",
                  render: (_, answer) => getChoiceOrderText(answer.question_id, answer.selected_choice_ids),
                },
                {
                  title: "정답",
                  key: "correct",
                  render: (_, answer) => getChoiceOrderText(answer.question_id, answer.correct_choice_ids),
                },
                {
                  title: "결과",
                  dataIndex: "is_correct",
                  width: 100,
                  render: (value: boolean) =>
                    value ? <Tag color="green">정답</Tag> : <Tag color="red">오답</Tag>,
                },
              ]}
            />
          </Space>
        ) : null}
      </Modal>

      <Modal
        title="예선 퀴즈 제출을 삭제하시겠습니까?"
        open={!!submissionToDelete}
        onCancel={() => {
          if (deletingSubmissionId === null) {
            setSubmissionToDelete(null);
          }
        }}
        onOk={() => void handleDeleteSubmission()}
        okText="삭제"
        cancelText="취소"
        okButtonProps={{ danger: true }}
        confirmLoading={deletingSubmissionId !== null}
        cancelButtonProps={{ disabled: deletingSubmissionId !== null }}
        closable={deletingSubmissionId === null}
        maskClosable={deletingSubmissionId === null}
        destroyOnHidden
      >
        {submissionToDelete ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <Text>
              제출 답안과 채점 결과가 모두 삭제되며, 해당 참가자는 이 퀴즈에
              다시 응시할 수 있습니다. 이 작업은 되돌릴 수 없습니다.
            </Text>
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label="팀명">
                {submissionToDelete.team_name}
              </Descriptions.Item>
              <Descriptions.Item label="사용자">
                {submissionToDelete.user_name || submissionToDelete.user_email}
              </Descriptions.Item>
              <Descriptions.Item label="이메일">
                {submissionToDelete.user_email}
              </Descriptions.Item>
              <Descriptions.Item label="퀴즈">
                {KIND_LABEL[selectedKind]}
              </Descriptions.Item>
              <Descriptions.Item label="점수">
                {getScoreText(submissionToDelete, totalPoints)}
              </Descriptions.Item>
              <Descriptions.Item label="제출 시간">
                {formatDateTime(submissionToDelete.submitted_at)}
              </Descriptions.Item>
            </Descriptions>
          </Space>
        ) : null}
      </Modal>
    </>
  );
}
