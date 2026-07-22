"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Empty,
  Form,
  Input,
  Modal,
  message,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  EditOutlined,
  LockOutlined,
  LogoutOutlined,
  MessageOutlined,
  ProjectOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoginRequired } from "@/components/auth/RouteGuards";
import { useAuth } from "@/lib/useAuth";
import { getApiErrorMessage } from "@/lib/api/errors";
import { updateMyName } from "@/lib/api/auth.client";
import { useMyContests, useMyQna } from "@/lib/queries/useMyPage";
import type { MyContestItem, MyQnaItem } from "@/lib/api/mypage.client";

const { Title, Text } = Typography;

type NameFormValues = {
  name: string;
};

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("ko-KR");
}

function contestStatusTag(status: MyContestItem["status"]) {
  if (status === "ONGOING") return <Tag color="green">진행중</Tag>;
  if (status === "UPCOMING") return <Tag color="blue">예정</Tag>;
  if (status === "ENDED") return <Tag>종료</Tag>;
  return <Tag>미정</Tag>;
}

function qnaStatusTag(status: MyQnaItem["status"]) {
  if (status === "ANSWERED") return <Tag color="green">답변 완료</Tag>;
  if (status === "CLOSED") return <Tag>종료</Tag>;
  return <Tag color="blue">접수</Tag>;
}

function memberTypeText(value: MyContestItem["member_type"]) {
  if (value === "LEADER") return "팀장";
  if (value === "MEMBER") return "팀원";
  return "-";
}

function formatScore(value: number | null | undefined) {
  if (value == null) return "-";
  return new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 6 }).format(value);
}

function ScoreDetail({ label, value }: { label: string; value: number | null }) {
  if (value == null) return null;
  return (
    <Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
      {label} {formatScore(value)}
    </Text>
  );
}

function renderPrelimScore(scores: MyContestItem["scores"]) {
  const prelim = scores?.prelim;
  if (!prelim) return <Text type="secondary">미공개</Text>;

  return (
    <Space orientation="vertical" size={0}>
      <Text strong>{formatScore(prelim.total_score)}</Text>
      <Space size={8} wrap>
        <ScoreDetail label="AI" value={prelim.ai_score} />
        <ScoreDetail label="SPACE" value={prelim.space_score} />
        <ScoreDetail label="라벨링" value={prelim.labeling_score} />
      </Space>
    </Space>
  );
}

function renderFinalScore(scores: MyContestItem["scores"]) {
  const finalScores = scores?.final;
  if (!finalScores) return <Text type="secondary">미공개</Text>;

  const representativeScore =
    finalScores.final_score ?? finalScores.private_score ?? finalScores.public_score;

  return (
    <Space orientation="vertical" size={0}>
      <Text strong>{formatScore(representativeScore)}</Text>
      <Space size={8} wrap>
        <ScoreDetail label="Public" value={finalScores.public_score} />
        <ScoreDetail label="Private" value={finalScores.private_score} />
        <ScoreDetail label="Final" value={finalScores.final_score} />
      </Space>
    </Space>
  );
}

export default function MyPage() {
  const queryClient = useQueryClient();
  const [nameForm] = Form.useForm<NameFormValues>();
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const { me } = useAuth();
  const { data: contests, isLoading: contestsLoading, isError: contestsError } =
    useMyContests();
  const { data: qnaItems, isLoading: qnaLoading, isError: qnaError } = useMyQna();
  const user = me?.user;
  const displayName = user?.name || user?.username || user?.email || "User";

  const updateNameMutation = useMutation({
    mutationFn: (values: NameFormValues) => updateMyName(values.name.trim()),
    onSuccess: async () => {
      message.success("이름을 변경했습니다.");
      setNameModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error) => {
      message.error(getApiErrorMessage(error, "이름 변경에 실패했습니다."));
    },
  });

  const openNameModal = () => {
    nameForm.setFieldsValue({ name: user?.name ?? "" });
    setNameModalOpen(true);
  };

  const submitNameChange = async () => {
    const values = await nameForm.validateFields();
    updateNameMutation.mutate(values);
  };

  const handleLogout = () => {
    const next = encodeURIComponent(window.location.origin + "/");
    window.location.href = `/api/proxy/auth/logout?next=${next}`;
  };

  const contestColumns: ColumnsType<MyContestItem> = [
    {
      title: "경진대회",
      dataIndex: "title",
      key: "title",
      render: (title: string, record) => (
        <Link href={`/contests/${record.contest_id}`}>{title}</Link>
      ),
    },
    {
      title: "상태",
      dataIndex: "status",
      key: "status",
      width: 110,
      render: contestStatusTag,
    },
    {
      title: "기간",
      key: "period",
      width: 220,
      render: (_, record) => `${formatDate(record.start_at)} ~ ${formatDate(record.end_at)}`,
    },
    {
      title: "팀 역할",
      dataIndex: "member_type",
      key: "member_type",
      width: 110,
      render: memberTypeText,
    },
    {
      title: "예선 총점",
      dataIndex: "scores",
      key: "prelim_score",
      width: 190,
      render: renderPrelimScore,
    },
    {
      title: "본선 점수",
      dataIndex: "scores",
      key: "final_score",
      width: 220,
      render: renderFinalScore,
    },
  ];

  const qnaColumns: ColumnsType<MyQnaItem> = [
    {
      title: "제목",
      dataIndex: "title",
      key: "title",
      render: (title: string, record) => {
        const href = record.contest_id
          ? `/contests/${record.contest_id}/qna/${record.id}`
          : `/qna/${record.id}`;
        return (
          <Space size={6}>
            {record.is_private ? <LockOutlined style={{ color: "#8c8c8c" }} /> : null}
            <Link href={href}>{title}</Link>
          </Space>
        );
      },
    },
    {
      title: "대회",
      dataIndex: "contest_title",
      key: "contest_title",
      width: 220,
      render: (value: string | null, record) =>
        record.contest_id ? (
          <Link href={`/contests/${record.contest_id}`}>{value ?? "경진대회"}</Link>
        ) : (
          value ?? "-"
        ),
    },
    {
      title: "상태",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: qnaStatusTag,
    },
    {
      title: "작성일",
      dataIndex: "created_at",
      key: "created_at",
      width: 120,
      render: formatDate,
    },
  ];

  return (
    <LoginRequired>
      <Space orientation="vertical" size={20} style={{ width: "100%" }}>
        <section
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <Space align="center" size={14}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                background: "#e6f4ff",
                color: "#004190",
                fontSize: 24,
              }}
            >
              <UserOutlined />
            </div>
            <div>
              <Title level={3} style={{ margin: 0 }}>
                My Page
              </Title>
              <Text type="secondary">{displayName}님의 활동을 한눈에 확인하세요.</Text>
            </div>
          </Space>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            로그아웃
          </Button>
        </section>

        <Card>
          <Descriptions
            bordered
            column={{ xs: 1, sm: 1, md: 3 }}
            items={[
              {
                key: "name",
                label: "이름",
                children: (
                  <Space size={8}>
                    <span>{user?.name || "-"}</span>
                    <Button
                      size="small"
                      icon={<EditOutlined />}
                      onClick={openNameModal}
                    >
                      변경
                    </Button>
                  </Space>
                ),
              },
              {
                key: "username",
                label: "아이디",
                children: user?.username || "-",
              },
              {
                key: "email",
                label: "이메일",
                children: user?.email || "-",
              },
            ]}
          />
        </Card>

        <Card>
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <Space align="center">
                <ProjectOutlined style={{ color: "#004190" }} />
                <Title level={4} style={{ margin: 0 }}>
                  참가한 경진대회
                </Title>
              </Space>
              <Link href="/contests">
                <Button>경진대회 목록</Button>
              </Link>
            </div>
            {contestsError ? (
              <Alert
                type="error"
                showIcon
                message="참가한 경진대회를 불러오지 못했습니다."
              />
            ) : (
              <Table<MyContestItem>
                rowKey={(record) => String(record.contest_id)}
                columns={contestColumns}
                dataSource={contests ?? []}
                loading={contestsLoading}
                scroll={{ x: 1050 }}
                pagination={{ pageSize: 5, showSizeChanger: false }}
                locale={{ emptyText: <Empty description="참가한 경진대회가 없습니다." /> }}
              />
            )}
          </Space>
        </Card>

        <Card>
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <Space align="center">
              <MessageOutlined style={{ color: "#004190" }} />
              <Title level={4} style={{ margin: 0 }}>
                내가 작성한 Q&A
              </Title>
            </Space>
            {qnaError ? (
              <Alert type="error" showIcon message="Q&A 목록을 불러오지 못했습니다." />
            ) : (
              <Table<MyQnaItem>
                rowKey={(record) => String(record.id)}
                columns={qnaColumns}
                dataSource={qnaItems ?? []}
                loading={qnaLoading}
                pagination={{ pageSize: 5, showSizeChanger: false }}
                locale={{ emptyText: <Empty description="작성한 Q&A가 없습니다." /> }}
              />
            )}
          </Space>
        </Card>
        <Modal
          title="이름 변경"
          open={nameModalOpen}
          okText="저장"
          cancelText="취소"
          confirmLoading={updateNameMutation.isPending}
          onOk={submitNameChange}
          onCancel={() => setNameModalOpen(false)}
          destroyOnHidden
        >
          <Form form={nameForm} layout="vertical" preserve={false}>
            <Form.Item
              name="name"
              label="이름"
              rules={[
                { required: true, whitespace: true, message: "이름을 입력해 주세요." },
                { max: 50, message: "이름은 50자 이하로 입력해 주세요." },
              ]}
            >
              <Input autoFocus placeholder="이름" />
            </Form.Item>
          </Form>
        </Modal>
      </Space>
    </LoginRequired>
  );
}
