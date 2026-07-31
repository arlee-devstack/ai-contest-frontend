"use client";

import React from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Collapse,
  List,
  Row,
  Space,
  Steps,
  Typography,
} from "antd";
import {
  CodeOutlined,
  DownloadOutlined,
  InfoCircleOutlined,
  RightOutlined,
  RocketOutlined,
} from "@ant-design/icons";

const { Paragraph, Text, Title } = Typography;

type Props = {
  kubeflowBaseUrl?: string;
  sampleFileUrl?: string;
  sampleFilename?: string;
  disabled?: boolean;
  disabledMessage?: string;
};

const pipelineSections = [
  {
    key: "1",
    label: "1. 기본 설정 영역",
    children: (
      <Space orientation="vertical" size={10} style={{ width: "100%" }}>
        <Paragraph>
          파이프라인이 실행될 <Text strong>기본 환경</Text>을 정의하는 영역입니다.
        </Paragraph>
        <Card size="small" style={{ background: "#fafafa" }}>
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{`from kfp import dsl, compiler, kubernetes

BASE_IMAGE = "docker.io/library/global-wheat-prep:v1"
DATASET_MOUNT = "/mnt/public_dataset"
SUBMISSION_MOUNT = "/home/jovyan/submission"`}</pre>
        </Card>
        <List
          size="small"
          dataSource={[
            "BASE_IMAGE: 파이프라인 실행 환경",
            "DATASET_MOUNT: 대회 데이터셋 경로",
            "SUBMISSION_MOUNT: submission.csv 저장 경로",
          ]}
          renderItem={(item) => <List.Item>{item}</List.Item>}
        />
      </Space>
    ),
  },
  {
    key: "2",
    label: "2. prepare_data",
    children: (
      <List
        size="small"
        dataSource={[
          "train.csv에서 image_id 목록 수집",
          "train / validation 분리",
          "분리 결과 JSON 저장",
        ]}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />
    ),
  },
  {
    key: "3",
    label: "3. train_model",
    children: (
      <List
        size="small"
        dataSource={[
          "학습 데이터 로드",
          "PyTorch DataLoader 구성",
          "모델 학습 후 model.pth 저장",
          "처음에는 num_epochs=1, batch_size=1 권장",
        ]}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />
    ),
  },
  {
    key: "4",
    label: "4. run_inference",
    children: (
      <List
        size="small"
        dataSource={[
          "학습된 모델 불러오기",
          "테스트 이미지 예측 수행",
          "submission.csv 생성",
        ]}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />
    ),
  },
  {
    key: "5",
    label: "5. validate_submission",
    children: (
      <List
        size="small"
        dataSource={[
          "필수 컬럼 검사",
          "행 수와 image_id 검사",
          "누락/추가된 ID 확인",
        ]}
        renderItem={(item) => <List.Item>{item}</List.Item>}
      />
    ),
  },
  {
    key: "6",
    label: "6. YAML 생성 및 Kubeflow 실행 개념",
    children: (
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <Alert
          type="warning"
          showIcon
          message="중요"
          description="sample_pipeline.py는 수정용 원본 코드이고, sample_pipeline.yaml은 Kubeflow에 업로드하는 실행용 파일입니다."
        />
        <List
          size="small"
          dataSource={[
            "Pipeline: 업로드된 파이프라인 정의",
            "Experiment: 실행 결과를 묶는 그룹",
            "Run: 실제 한 번 실행한 기록",
          ]}
          renderItem={(item) => <List.Item>{item}</List.Item>}
        />
      </Space>
    ),
  },
];

export default function FinalPipelineTab({
  kubeflowBaseUrl,
  sampleFileUrl,
  sampleFilename,
  disabled,
  disabledMessage,
}: Props) {
  const onOpenKubeflow = () => {
    if (disabled || !kubeflowBaseUrl) return;
    window.open(kubeflowBaseUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Space orientation="vertical" style={{ width: "100%" }} size="large">
      <Card>
        {disabled && disabledMessage ? (
          <Alert
            type="warning"
            showIcon
            message={disabledMessage}
            style={{ marginBottom: 16 }}
          />
        ) : null}
        {!kubeflowBaseUrl ? (
          <Alert
            type="info"
            showIcon
            message="Kubeflow 접속 주소가 설정되지 않았습니다."
            description="파이프라인 안내는 확인할 수 있지만 Kubeflow 바로가기는 사용할 수 없습니다."
            style={{ marginBottom: 16 }}
          />
        ) : null}
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} lg={16}>
            <Space orientation="vertical" size={8} style={{ width: "100%" }}>
              <Title level={4} style={{ margin: 0 }}>
                Kubeflow 파이프라인 안내
              </Title>
              <Paragraph style={{ marginBottom: 0 }}>
                샘플 파일을 다운로드한 뒤 Kubeflow의 <Text strong>Pipelines</Text> 메뉴에서
                파이프라인을 등록하고, <Text strong>Experiment</Text>를 선택한 뒤
                <Text strong>Create Run</Text>으로 실행합니다.
              </Paragraph>
            </Space>
          </Col>

          <Col xs={24} lg={8}>
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              <Button
                type="primary"
                icon={<RocketOutlined />}
                size="large"
                block
                onClick={onOpenKubeflow}
                disabled={disabled || !kubeflowBaseUrl}
              >
                Kubeflow 바로가기
              </Button>

              <Button
                icon={<DownloadOutlined />}
                size="large"
                block
                href={sampleFileUrl}
                disabled={!sampleFileUrl}
              >
                샘플 파일 다운로드
              </Button>

              <Paragraph type="secondary" style={{ margin: 0 }}>
                {sampleFilename ? <>대회 샘플 파일: <Text strong>{sampleFilename}</Text></> : "관리자가 등록한 샘플 파일이 없습니다."}
              </Paragraph>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card
        title={
          <Space>
            <RocketOutlined />
            <span>한눈에 보는 전체 흐름</span>
          </Space>
        }
      >
        <Steps
          items={[
            {
              title: "준비",
              description: "샘플 ZIP 다운로드 및 코드 확인",
            },
            {
              title: "Kubeflow 실행",
              description: "Pipeline 업로드 → Experiment 선택 → Run 실행",
            },
            {
              title: "결과 확인 및 제출",
              description: "submission.csv 확인 후 제출 탭에서 제출",
            },
          ]}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={10}>
          <Card
            title={
              <Space>
                <InfoCircleOutlined />
                <span>Kubeflow 개념 이해</span>
              </Space>
            }
          >
            <List
              size="small"
              dataSource={[
                "Pipelines: pipeline.yaml을 업로드하고 등록하는 메뉴",
                "Experiments: 여러 Run 결과를 묶어 관리하는 그룹",
                "Runs: 실제 실행 기록과 상태, 로그를 확인하는 곳",
              ]}
              renderItem={(item) => <List.Item>{item}</List.Item>}
            />
            <Alert
              style={{ marginTop: 16 }}
              type="info"
              showIcon
              message="쉽게 이해하면"
              description="Pipeline은 실행 템플릿, Experiment는 실행 묶음, Run은 실제 실행 1회라고 생각하면 됩니다."
            />
          </Card>
        </Col>

        <Col xs={24} xl={14}>
          <Card
            title={
              <Space>
                <RocketOutlined />
                <span>Kubeflow 실행 순서</span>
              </Space>
            }
          >
            <List
              size="large"
              dataSource={[
                {
                  title: "1. Sample ZIP 다운로드",
                  desc: "sample_pipeline.py와 sample_pipeline.yaml 파일을 내려받아 구조를 확인합니다.",
                },
                {
                  title: "2. sample_pipeline.py 확인 또는 수정",
                  desc: "epoch, batch size, learning rate 등 필요한 값을 수정합니다.",
                },
                {
                  title: "3. Pipelines 메뉴에서 YAML 업로드",
                  desc: "Kubeflow의 Pipelines 메뉴에서 sample_pipeline.yaml을 업로드합니다.",
                },
                {
                  title: "4. Experiment 선택 또는 생성",
                  desc: "실행 결과를 묶어 관리할 Experiment를 선택하거나 새로 만듭니다.",
                },
                {
                  title: "5. Create Run으로 실행",
                  desc: "등록된 Pipeline에서 Create Run을 눌러 실행을 시작합니다.",
                },
                {
                  title: "6. Runs에서 상태와 로그 확인",
                  desc: "Running / Succeeded / Failed 상태와 로그를 확인합니다.",
                },
                {
                  title: "7. submission.csv 확인 후 제출",
                  desc: "결과 파일 생성 여부를 확인한 뒤 제출 탭에서 제출합니다.",
                },
              ]}
              renderItem={(item) => (
                <List.Item>
                  <Space orientation="vertical" size={2}>
                    <Text strong>{item.title}</Text>
                    <Text type="secondary">{item.desc}</Text>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <Space>
            <CodeOutlined />
            <span>샘플 파일 설명</span>
          </Space>
        }
      >
        <Space orientation="vertical" size="small">
          <Paragraph style={{ marginBottom: 0 }}>
            <Text strong>sample_pipeline.py</Text>: 파이프라인 원본 코드입니다. 직접 수정할 수 있는 파일이며,
            학습/추론 로직과 파이프라인 구조가 들어 있습니다.
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            <Text strong>sample_pipeline.yaml</Text>: Kubeflow의 Pipelines 메뉴에 업로드하는 실행용 파일입니다.
          </Paragraph>
        </Space>
      </Card>

      <Card
        title={
          <Space>
            <CodeOutlined />
            <span>sample_pipeline.py 영역별 설명</span>
          </Space>
        }
      >
        <Collapse
          items={pipelineSections}
          expandIcon={({ isActive }) => <RightOutlined rotate={isActive ? 90 : 0} />}
        />
      </Card>

      <Card title="주의사항">
        <Space orientation="vertical" style={{ width: "100%" }} size="middle">
          <Alert
            type="warning"
            showIcon
            message="이 페이지에서는 실행하지 않습니다"
            description="파이프라인 업로드와 실행은 Kubeflow에서 진행하세요. 이 페이지는 개념 설명, 샘플 다운로드, 사용 가이드를 제공합니다."
          />
          <Alert
            type="info"
            showIcon
            message="초기 테스트 권장"
            description="처음에는 num_epochs=1, batch_size=1처럼 작은 값으로 테스트하는 것을 권장합니다."
          />
        </Space>
      </Card>
    </Space>
  );
}
