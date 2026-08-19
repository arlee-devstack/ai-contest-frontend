"use client";

import {
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Table,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { apiFetchClient } from "@/lib/api/apiFetch.client";
import {
  SubmissionCompensation,
  createSubmissionCompensation,
  deleteSubmissionCompensation,
  listSubmissionCompensations,
} from "@/lib/api/admin.client";

type TeamOption = { team_id: number; team_name: string };

type Props = {
  contestId: number;
};

async function getTeamOptions(contestId: number): Promise<TeamOption[]> {
  const payload = await apiFetchClient<unknown>(
    `/api/proxy/admin/contests/${contestId}/final-submissions/teams`,
    { method: "GET" }
  );

  const items = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as Record<string, unknown>).items ??
        (payload as Record<string, unknown>).teams ??
        (payload as Record<string, unknown>).data)
      : null;

  if (!Array.isArray(items)) return [];

  return items
    .filter(
      (item): item is { team_id: number; team_name: string } =>
        typeof item === "object" && item !== null && "team_id" in item
    )
    .map((item) => ({ team_id: item.team_id, team_name: item.team_name }));
}

type FormValues = {
  team_id: number;
  compensation_date: Dayjs;
  bonus_count: number;
  reason?: string;
};

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR");
}

export default function AdminSubmissionCompensationPanel({ contestId }: Props) {
  const [rows, setRows] = useState<SubmissionCompensation[]>([]);
  const [teamOptions, setTeamOptions] = useState<TeamOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [form] = Form.useForm<FormValues>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ items }, teams] = await Promise.all([
        listSubmissionCompensations(contestId),
        getTeamOptions(contestId),
      ]);
      setRows(items);
      setTeamOptions(teams);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "제출 횟수 보정 목록을 불러오지 못했습니다."
      );
    } finally {
      setLoading(false);
    }
  }, [contestId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      await createSubmissionCompensation(contestId, {
        team_id: values.team_id,
        compensation_date: values.compensation_date.format("YYYY-MM-DD"),
        bonus_count: values.bonus_count,
        reason: values.reason || null,
      });
      message.success("제출 횟수 보정을 적용했습니다.");
      form.resetFields();
      await load();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "보정 적용에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row: SubmissionCompensation) => {
    setDeletingId(row.id);
    try {
      await deleteSubmissionCompensation(contestId, row.id);
      message.success("보정을 취소했습니다.");
      await load();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "보정 취소에 실패했습니다.");
    } finally {
      setDeletingId(null);
    }
  };

  const columns: ColumnsType<SubmissionCompensation> = [
    {
      title: "팀",
      dataIndex: "team_name",
      render: (_, row) => row.team_name || `team_id=${row.team_id}`,
    },
    { title: "적용 날짜 (KST)", dataIndex: "compensation_date", width: 140 },
    { title: "추가 허용 횟수", dataIndex: "bonus_count", width: 110, align: "center" },
    { title: "사유", dataIndex: "reason", render: (v: string | null) => v || "-" },
    {
      title: "등록자",
      dataIndex: "created_by",
      width: 200,
      render: (v: string | null) => v || "-",
    },
    {
      title: "등록 시각",
      dataIndex: "created_at",
      width: 180,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: "",
      key: "actions",
      width: 60,
      render: (_, row) => (
        <Popconfirm
          title="이 보정을 취소하시겠습니까?"
          onConfirm={() => void handleDelete(row)}
          okText="취소함"
          cancelText="닫기"
        >
          <Button
            size="small"
            danger
            icon={<DeleteOutlined />}
            loading={deletingId === row.id}
          />
        </Popconfirm>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
      <Typography.Text type="secondary">
        시스템 장애 등으로 제출 기회를 잃은 팀에 한해, 특정 날짜(KST)에만 일일 제출
        한도를 일시적으로 늘려줍니다. 기존 submission/leaderboard 기록은 변경되지
        않으며, 보정분까지 모두 사용하면 다시 자동으로 차단됩니다.
      </Typography.Text>

      <Form<FormValues>
        form={form}
        layout="inline"
        onFinish={(values) => void handleSubmit(values)}
        initialValues={{ bonus_count: 1, compensation_date: dayjs() }}
      >
        <Form.Item name="team_id" rules={[{ required: true, message: "팀을 선택하세요" }]}>
          <Select
            placeholder="팀 선택"
            style={{ width: 220 }}
            showSearch
            optionFilterProp="label"
            options={teamOptions.map((t) => ({ value: t.team_id, label: t.team_name }))}
          />
        </Form.Item>
        <Form.Item
          name="compensation_date"
          rules={[{ required: true, message: "날짜를 선택하세요" }]}
        >
          <DatePicker placeholder="적용 날짜 (KST)" />
        </Form.Item>
        <Form.Item name="bonus_count" rules={[{ required: true }]}>
          <InputNumber min={1} max={20} addonBefore="+" style={{ width: 100 }} />
        </Form.Item>
        <Form.Item name="reason">
          <Input placeholder="사유 (선택, 예: 8/18 중복 제출 장애 보정)" style={{ width: 260 }} />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={submitting}>
            보정 적용
          </Button>
        </Form.Item>
      </Form>

      <Table
        rowKey="id"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={false}
      />
    </Space>
  );
}
