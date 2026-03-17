"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Divider,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
  message,
  Spin,
} from "antd";
import type { UploadProps } from "antd";
import {
  DownloadOutlined,
  LinkOutlined,
  PlayCircleOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { useParticipation } from "@/lib/queries/useParticipation";
import { buildNotebookUrl } from "@/lib/utils/notebook";
import { createSubmission } from "@/lib/api/submission";
import { useSubmissionHistory } from "@/lib/queries/useSubmissionHistory";
import type { SubmissionHistoryItem } from "@/lib/api/submission";

const { Title, Paragraph, Text } = Typography;

const KUBEFLOW_BASE_URL = process.env.NEXT_PUBLIC_KUBEFLOW_BASE_URL ?? "";

type RunRow = {
  key: string;
  runId: string;
  name: string;
  status: "SUCCEEDED" | "RUNNING" | "FAILED" | "PENDING";
  startedAt: string;
  finishedAt?: string;
};

type SubmissionRow = {
  key: string;
  id: string;
  score?: number;
  status: "EVALUATING" | "SCORED" | "FAILED";
  createdAt: string;
};

export default function FinalPage() {
  const dailyLimit = 5;
  const params = useParams<{ id: string }>();
  const contestId = Number(params?.id);

  const { data: participation, isLoading: participationLoading } = useParticipation(contestId);

  const notebookUrl = useMemo(() => {
    if (!participation?.participating || !participation?.team_id) return null;

    const ns = `c${contestId}_t${participation.team_id}`;
    const notebookName = ns;
    return `${KUBEFLOW_BASE_URL}/notebook/${ns}/${notebookName}/lab`;
  }, [contestId, participation]);

  const canOpenNotebook =
    !!participation?.participating &&
    !!participation?.team_id &&
    participation?.role === "FINALIST";

  const [pipelineFile, setPipelineFile] = useState<File | null>(null);
  const [submitLoading, setSubmitLoading] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const [submitMessage, setSubmitMessage] = useState<string>("");
  const [enableSubmissionPolling, setEnableSubmissionPolling] = useState<boolean>(false);

  const {
    data: submissionHistory = [],
    isLoading: submissionHistoryLoading,
    isFetching: submissionHistoryFetching,
    refetch: refetchSubmissionHistory,
  } = useSubmissionHistory(
    contestId,
    participation?.team_id ?? undefined,
    enableSubmissionPolling
  );

  const todayCount = countTodaySubmissions(submissionHistory);
  const activeSubmissionExists = hasActiveSubmission(submissionHistory);

  React.useEffect(() => {
    setEnableSubmissionPolling(activeSubmissionExists);
  }, [activeSubmissionExists]);

  const latestScore =
    submissionHistory.find((item) => item.public_score != null)?.public_score ?? null;

  const notebookInfo = useMemo(() => {
    if (!participation?.participating || !participation?.team_id) return null;

    return buildNotebookUrl({
      contestId,
      teamId: participation.team_id,
    });
  }, [contestId, participation]);

  function isToday(dateString: string): boolean {
    const d = new Date(dateString);
    const now = new Date();

    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }

  function countTodaySubmissions(items: SubmissionHistoryItem[]): number {
    return items.filter((item) => isToday(item.submitted_at)).length;
  }

  function hasActiveSubmission(items: SubmissionHistoryItem[]): boolean {
    return items.some(
      (item) => item.status === "PENDING" || item.status === "RUNNING"
    );
  }

  const runs: RunRow[] = [
    {
      key: "1",
      runId: "run_001",
      name: "baseline",
      status: "SUCCEEDED",
      startedAt: "2026-03-03 10:12",
      finishedAt: "2026-03-03 10:27",
    },
    {
      key: "2",
      runId: "run_002",
      name: "tune-lr",
      status: "RUNNING",
      startedAt: "2026-03-03 10:40",
    },
  ];

  const submissions: SubmissionRow[] = submissionHistory.map((item) => ({
    key: String(item.id),
    id: String(item.id),
    score: item.public_score ?? undefined,
    status:
      item.status === "SUCCESS"
        ? "SCORED"
        : item.status === "FAILED"
          ? "FAILED"
          : "EVALUATING",
    createdAt: new Date(item.submitted_at).toLocaleString("ko-KR"),
  }));

  const pipelineUploadProps: UploadProps = {
    accept: ".yaml,.yml",
    maxCount: 1,
    beforeUpload: (file) => {
      setPipelineFile(file as File);
      message.success(`Pipeline 파일 선택됨: ${file.name}`);
      return false;
    },
    onRemove: () => setPipelineFile(null),
  };

  const onDownloadExamplePipeline = () => {
    message.info("TODO: 예시 pipeline.yaml 다운로드 연결");
  };

  const onStartRun = async () => {
    if (!pipelineFile) {
      message.error("pipeline.yaml을 먼저 선택하세요.");
      return;
    }
    message.info("TODO: Kubeflow/KFP Run 생성 연결");
  };

  const onOpenNotebook = () => {
    if (!canOpenNotebook || !notebookInfo?.url) {
      message.error("Notebook 접근 권한이 없습니다.");
      return;
    }

    window.open(notebookInfo.url, "_blank", "noopener,noreferrer");
  };

  const onSubmit = async (): Promise<void> => {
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
      const errorMsg =
        error instanceof Error ? error.message : "제출에 실패했습니다.";

      setSubmitSuccess(false);
      setSubmitMessage(errorMsg);

      message.error(errorMsg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const runColumns = [
    { title: "Run ID", dataIndex: "runId", key: "runId" },
    { title: "Name", dataIndex: "name", key: "name" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (s: RunRow["status"]) => {
        const color =
          s === "SUCCEEDED" ? "green" : s === "RUNNING" ? "blue" : s === "FAILED" ? "red" : "default";
        return <Tag color={color}>{s}</Tag>;
      },
    },
    { title: "Started", dataIndex: "startedAt", key: "startedAt" },
    { title: "Finished", dataIndex: "finishedAt", key: "finishedAt", render: (v: string) => v || "-" },
  ];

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
    { title: "Score", dataIndex: "score", key: "score", render: (v: number) => (typeof v === "number" ? v : "-") },
    { title: "Created", dataIndex: "createdAt", key: "createdAt" },
  ];

  if (participationLoading) {
    return (
      <div style={{ padding: 24 }}>
        <Spin />
      </div>
    );
  }

  return (
    <Space orientation="vertical" size="large" style={{ width: "100%" }}>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <Title level={4} style={{ margin: 0 }}>
              본선
            </Title>
            <Text type="secondary">Kubeflow Notebook / Pipeline 기반 실행 및 제출</Text>
          </div>

          <Space>
            <Tag color="gold">D-day</Tag>
            <Text strong>+00</Text>
          </Space>
        </div>

        <Divider />

        <Alert
          type="info"
          showIcon
          message="안내"
          description="본선은 (1) 파이프라인 업로드/실행 또는 (2) 노트북 환경에서 실험 후 (3) 제출로 진행합니다."
        />
      </Card>

      <Card>
        <Tabs
          defaultActiveKey="guide"
          items={[
            {
              key: "guide",
              label: "본선 안내",
              children: (
                <Space orientation="vertical" style={{ width: "100%" }} size="large">
                  <Descriptions bordered size="small" column={1}>
                    <Descriptions.Item label="진행 흐름">
                      <ol style={{ margin: 0, paddingLeft: 18 }}>
                        <li>파이프라인 또는 노트북에서 학습/추론 실행</li>
                        <li>결과 파일 생성</li>
                        <li>제출 탭에서 제출 파일 업로드</li>
                      </ol>
                    </Descriptions.Item>
                    <Descriptions.Item label="주의사항">
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        <li>제출 제한(하루 {dailyLimit}회)</li>
                        <li>제출 파일: submission.csv / model.pth (예시)</li>
                        <li>Kubeflow 접근은 로그인/권한 기반으로 제어</li>
                      </ul>
                    </Descriptions.Item>
                  </Descriptions>
                </Space>
              ),
            },
            {
              key: "pipeline",
              label: "파이프라인",
              children: (
                <Space orientation="vertical" style={{ width: "100%" }} size="large">
                  <Space wrap>
                    <Upload {...pipelineUploadProps}>
                      <Button icon={<UploadOutlined />}>Pipeline.yaml 업로드</Button>
                    </Upload>

                    <Button icon={<DownloadOutlined />} onClick={onDownloadExamplePipeline}>
                      예시 pipeline 다운로드
                    </Button>

                    <Button type="primary" icon={<PlayCircleOutlined />} onClick={onStartRun} disabled={!pipelineFile}>
                      실행
                    </Button>

                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {pipelineFile ? `선택됨: ${pipelineFile.name}` : "pipeline 파일을 선택하세요"}
                    </Text>
                  </Space>

                  <Card size="small" title="실행 기록">
                    <Table columns={runColumns} dataSource={runs} pagination={false} />
                  </Card>
                </Space>
              ),
            },
            {
              key: "notebook",
              label: "노트북",
              children: (
                <Space orientation="vertical" style={{ width: "100%" }} size="large">
                  {!participation?.participating && (
                    <Alert type="warning" showIcon message="참가 중인 팀 정보가 없습니다." />
                  )}

                  {participation?.participating && participation?.role !== "FINALIST" && (
                    <Alert type="warning" showIcon message="본선 진출자만 Notebook에 접근할 수 있습니다." />
                  )}

                  {canOpenNotebook && notebookUrl && (
                    <Alert
                      type="success"
                      showIcon
                      message="Notebook 접근 가능"
                      description={
                        <div>
                          <div>namespace: {`c${contestId}_t${participation?.team_id}`}</div>
                          <div>notebook: {`c${contestId}_t${participation?.team_id}`}</div>
                        </div>
                      }
                    />
                  )}

                  <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
                    <Button
                      size="large"
                      type="primary"
                      icon={<LinkOutlined />}
                      onClick={onOpenNotebook}
                      disabled={!canOpenNotebook}
                    >
                      Notebook 이동
                    </Button>
                  </div>
                </Space>
              ),
            },
            {
              key: "submit",
              label: "제출",
              children: (
                <Spin spinning={submitLoading} description="제출 처리 중입니다...">
                  <Space orientation="vertical" style={{ width: "100%" }} size="large">
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                      <Card size="small" title="내 제출 현황">
                        <ul style={{ margin: 0, paddingLeft: 18 }}>
                          <li>
                            오늘 제출 횟수: <b>{todayCount}</b> / {dailyLimit}
                          </li>
                          <li>
                            최근 점수: <b>{latestScore}</b>
                          </li>
                        </ul>
                      </Card>

                      <Card size="small" title="제출 규칙">
                        <ul style={{ margin: 0, paddingLeft: 18 }}>
                          <li>하루 최대 {dailyLimit}회 제출 가능</li>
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

                    <Paragraph type="secondary" style={{ margin: 0 }}>
                      contest_id: {contestId}
                    </Paragraph>
                  </Space>
                </Spin>
              ),
            }
          ]}
        />
      </Card>
    </Space>
  );
}