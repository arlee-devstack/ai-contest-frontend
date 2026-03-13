"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Divider,
  Form,
  Input,
  InputNumber,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import type { UploadProps } from "antd";
import {
  CloudUploadOutlined,
  DownloadOutlined,
  LinkOutlined,
  PlayCircleOutlined,
  UploadOutlined,
} from "@ant-design/icons";

const { Title, Paragraph, Text } = Typography;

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
  const params = useParams<{ id: string }>();
  const contestId = useMemo(() => params?.id, [params]);

  // --- (임시) 상태: 나중에 API로 대체 ---
  const [todayCount, setTodayCount] = useState<number>(2);
  const [dailyLimit] = useState<number>(5);
  const [latestScore] = useState<number>(65.5);

  const [pipelineFile, setPipelineFile] = useState<File | null>(null);
  const [submissionCsv, setSubmissionCsv] = useState<File | null>(null);
  const [modelPth, setModelPth] = useState<File | null>(null);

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

  const submissions: SubmissionRow[] = [
    { key: "s1", id: "sub_001", score: 65.5, status: "SCORED", createdAt: "2026-03-03 09:30" },
    { key: "s2", id: "sub_002", status: "EVALUATING", createdAt: "2026-03-03 10:05" },
  ];

  // --- Upload props (auto-upload 막고 파일만 잡음) ---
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

  const submissionCsvProps: UploadProps = {
    accept: ".csv",
    maxCount: 1,
    beforeUpload: (file) => {
      setSubmissionCsv(file as File);
      message.success(`submission.csv 선택됨: ${file.name}`);
      return false;
    },
    onRemove: () => setSubmissionCsv(null),
  };

  const modelPthProps: UploadProps = {
    accept: ".pth",
    maxCount: 1,
    beforeUpload: (file) => {
      setModelPth(file as File);
      message.success(`model.pth 선택됨: ${file.name}`);
      return false;
    },
    onRemove: () => setModelPth(null),
  };

  // --- Actions (TODO: 백엔드/Kubeflow 연동) ---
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
    message.info("TODO: Notebook 접근 URL 연결");
  };

  const onSubmit = async () => {
    if (!submissionCsv || !modelPth) {
      message.error("submission.csv 와 model.pth 둘 다 필요합니다.");
      return;
    }
    if (todayCount >= dailyLimit) {
      message.error("오늘 제출 가능 횟수를 초과했습니다.");
      return;
    }
    message.success("TODO: 제출 업로드/평가 연결 (현재는 UI만)");
    setTodayCount((v) => v + 1);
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

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      {/* 상단: 본선 헤더(배너/설명 영역은 layout에서 이미 있으면 제거 가능) */}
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

      {/* ✅ 너가 원한 “상단 탭” */}
      <Card>
        <Tabs
          defaultActiveKey="guide"
          items={[
            {
              key: "guide",
              label: "본선 안내",
              children: (
                <Space direction="vertical" style={{ width: "100%" }} size="large">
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

                  <Alert
                    type="warning"
                    showIcon
                    message="TODO"
                    description="여기에 백엔드에서 내려주는 본선 규정/데이터셋/평가 방법/제출 형식 등을 붙일 예정"
                  />
                </Space>
              ),
            },
            {
              key: "pipeline",
              label: "파이프라인",
              children: (
                <Space direction="vertical" style={{ width: "100%" }} size="large">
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

                  <Card size="small" title="파라미터 설정">
                    <Form
                      layout="vertical"
                      onFinish={(values) => {
                        console.log("pipeline params:", values);
                        message.info("TODO: 파라미터 저장/반영 연결");
                      }}
                    >
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                        <Form.Item label="epochs" name="epochs" initialValue={10}>
                          <InputNumber min={1} style={{ width: "100%" }} />
                        </Form.Item>
                        <Form.Item label="batch_size" name="batch_size" initialValue={32}>
                          <InputNumber min={1} style={{ width: "100%" }} />
                        </Form.Item>
                        <Form.Item label="learning_rate" name="learning_rate" initialValue={0.0001}>
                          <Input />
                        </Form.Item>
                        <Form.Item label="seed" name="seed" initialValue={42}>
                          <InputNumber min={0} style={{ width: "100%" }} />
                        </Form.Item>
                      </div>

                      <Space>
                        <Button htmlType="submit" icon={<CloudUploadOutlined />}>
                          파라미터 저장
                        </Button>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          (나중에 저장 → 백엔드 반영 → KFP Run 생성에 사용)
                        </Text>
                      </Space>
                    </Form>
                  </Card>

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
                <Space direction="vertical" style={{ width: "100%" }} size="large">
                  <Alert
                    type="info"
                    showIcon
                    message="Notebook 이동"
                    description="본선 진출 사용자만 Kubeflow Notebook에 접근할 수 있도록 백엔드에서 권한 체크 후 URL을 발급합니다."
                  />

                  <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
                    <Button size="large" type="primary" icon={<LinkOutlined />} onClick={onOpenNotebook}>
                      Notebook 이동
                    </Button>
                  </div>

                  <Card size="small" title="TODO: 구현 포인트">
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      <li>백엔드: 본선 진출 여부 확인 (TeamMember.role === FINALIST)</li>
                      <li>백엔드: Kubeflow Notebook/Profile 연동 후 접근 URL/Proxy 제공</li>
                      <li>프론트: 버튼 클릭 → URL 받아 새 탭/리다이렉트</li>
                    </ul>
                  </Card>
                </Space>
              ),
            },
            {
              key: "submit",
              label: "제출",
              children: (
                <Space direction="vertical" style={{ width: "100%" }} size="large">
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
                        <li>submission.csv / model.pth 필수</li>
                        <li>제출 후 평가 완료까지 시간이 걸릴 수 있음</li>
                      </ul>
                    </Card>
                  </div>

                  <Card size="small" title="제출 파일 업로드">
                    <Space direction="vertical" style={{ width: "100%" }}>
                      <Space wrap>
                        <Upload {...submissionCsvProps}>
                          <Button icon={<UploadOutlined />}>submission.csv 선택</Button>
                        </Upload>
                        <Upload {...modelPthProps}>
                          <Button icon={<UploadOutlined />}>model.pth 선택</Button>
                        </Upload>

                        <Button type="primary" size="large" onClick={onSubmit}>
                          제출
                        </Button>
                      </Space>

                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {submissionCsv ? `CSV: ${submissionCsv.name}` : "CSV: 미선택"} /{" "}
                        {modelPth ? `PTH: ${modelPth.name}` : "PTH: 미선택"}
                      </Text>
                    </Space>
                  </Card>

                  <Card size="small" title="제출 기록">
                    <Table columns={submissionColumns} dataSource={submissions} pagination={false} />
                  </Card>

                  <Paragraph type="secondary" style={{ margin: 0 }}>
                    contest_id: {contestId}
                  </Paragraph>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </Space>
  );
}