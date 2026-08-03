"use client";

import {
  Alert, App, Button, DatePicker, Form, Input, Modal, Popconfirm, Select,
  Space, Switch, Table, Tabs, Tag, Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useEffect, useState } from "react";
import {
  createBlockRule, deleteBlockRule, listBlockAttempts, listBlockRules,
  updateBlockRule, type BlockedAttemptLog, type BlockedParticipant,
  type BlockMatchType,
} from "@/lib/api/blocklist.client";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

type RuleScope = "contest" | "global";
type RuleFilterScope = RuleScope | "all";

type RuleFormValues = {
  competition_scope: RuleScope;
  email: string;
  match_type: BlockMatchType;
  reason?: string;
  expires_at?: Dayjs | null;
  is_active?: boolean;
};

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString("ko-KR") : "영구";

export default function ContestBlocklistPanel({
  contestId,
  enabled = true,
}: {
  contestId: number;
  enabled?: boolean;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<RuleFormValues>();
  const [rules, setRules] = useState<BlockedParticipant[]>([]);
  const [ruleTotal, setRuleTotal] = useState(0);
  const rulePagination = useUrlPagination({
    pageParam: "blockRulePage",
    pageSizeParam: "blockRulePageSize",
  });
  const { page: rulePage, pageSize: ruleSize } = rulePagination;
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [ruleScope, setRuleScope] = useState<RuleFilterScope>("all");
  const [rulesLoading, setRulesLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BlockedParticipant | null>(null);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState<BlockedAttemptLog[]>([]);
  const [logTotal, setLogTotal] = useState(0);
  const logPagination = useUrlPagination({
    defaultPageSize: 20,
    pageParam: "blockLogPage",
    pageSizeParam: "blockLogPageSize",
  });
  const { page: logPage, pageSize: logSize } = logPagination;
  const [logLoading, setLogLoading] = useState(false);
  const [dateRange, setDateRange] = useState<[string | undefined, string | undefined] | null>(null);

  const loadRules = useCallback(async () => {
    setRulesLoading(true);
    try {
      const data = await listBlockRules({
        page: rulePage,
        size: ruleSize,
        competitionId: ruleScope === "contest" ? contestId : undefined,
        search: search || undefined,
      });
      setRules(data.items);
      setRuleTotal(data.total);
    } catch (error) {
      message.error(getApiErrorMessage(error, "차단 규칙을 불러오지 못했습니다."));
    } finally {
      setRulesLoading(false);
    }
  }, [contestId, message, rulePage, ruleScope, ruleSize, search]);

  const loadLogs = useCallback(async () => {
    setLogLoading(true);
    try {
      const data = await listBlockAttempts({
        page: logPage,
        size: logSize,
        competitionId: contestId,
        dateFrom: dateRange?.[0],
        dateTo: dateRange?.[1],
      });
      setLogs(data.items);
      setLogTotal(data.total);
    } catch (error) {
      message.error(getApiErrorMessage(error, "차단 시도 로그를 불러오지 못했습니다."));
    } finally {
      setLogLoading(false);
    }
  }, [contestId, dateRange, logPage, logSize, message]);

  useEffect(() => {
    if (!enabled) return;
    void loadRules();
  }, [enabled, loadRules]);
  useEffect(() => {
    if (!enabled) return;
    void loadLogs();
  }, [enabled, loadLogs]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ competition_scope: "contest", match_type: "exact", is_active: true });
    setModalOpen(true);
  };

  const openEdit = (rule: BlockedParticipant) => {
    setEditing(rule);
    form.setFieldsValue({
      competition_scope: rule.competition_id == null ? "global" : "contest",
      email: rule.email_normalized,
      match_type: rule.match_type,
      reason: rule.reason ?? undefined,
      expires_at: rule.expires_at ? dayjs(rule.expires_at) : null,
      is_active: rule.is_active,
    });
    setModalOpen(true);
  };

  const handleFinishFailed = () => {
    message.warning("차단 대상과 유형을 확인해 주세요.");
  };

  const saveRule = async (values: RuleFormValues) => {
    setSaving(true);
    try {
      if (editing) {
        await updateBlockRule(editing.id, {
          reason: values.reason?.trim() || null,
          expires_at: values.expires_at?.toISOString() ?? null,
          is_active: values.is_active === true,
        });
        message.success("차단 규칙을 수정했습니다.");
      } else {
        await createBlockRule({
          competition_id: values.competition_scope === "global" ? null : contestId,
          email: values.email.trim(),
          match_type: values.match_type,
          reason: values.reason?.trim() || undefined,
          expires_at: values.expires_at?.toISOString() ?? null,
        });
        message.success("차단 규칙을 추가했습니다.");
      }
      setModalOpen(false);
      rulePagination.setPagination(1, ruleSize);
      await loadRules();
    } catch (error) {
      message.error(getApiErrorMessage(error, editing ? "차단 규칙 수정에 실패했습니다." : "차단 규칙 추가에 실패했습니다."));
    } finally {
      setSaving(false);
    }
  };

  const ruleColumns: ColumnsType<BlockedParticipant> = [
    {
      title: "이메일 / 도메인", dataIndex: "email_normalized", width: 240,
      render: (value: string) => <Typography.Text copyable>{value}</Typography.Text>,
    },
    {
      title: "범위", dataIndex: "competition_id", width: 110,
      render: (value: number | null) =>
        value == null ? <Tag color="gold">전체</Tag> : <Tag color="blue">{"#" + value}</Tag>,
    },
    {
      title: "유형", dataIndex: "match_type", width: 100,
      render: (value: BlockMatchType) =>
        value === "exact" ? <Tag color="blue">이메일</Tag> : <Tag color="purple">도메인</Tag>,
    },
    { title: "사유", dataIndex: "reason", render: (value: string | null) => value || "-" },
    { title: "만료", dataIndex: "expires_at", width: 180, render: formatDate },
    {
      title: "상태", dataIndex: "is_active", width: 90,
      render: (value: boolean) => value ? <Tag color="green">활성</Tag> : <Tag>비활성</Tag>,
    },
    {
      title: "관리", key: "actions", width: 130, fixed: "right",
      render: (_: unknown, row: BlockedParticipant) => (
        <Space>
          <Button size="small" onClick={() => openEdit(row)}>수정</Button>
          <Popconfirm
            title="이 차단 규칙을 삭제할까요?"
            description="삭제 후에는 비활성 상태로 처리됩니다."
            okText="삭제" cancelText="취소"
            onConfirm={async () => {
              try {
                await deleteBlockRule(row.id);
                message.success("차단 규칙을 삭제했습니다.");
                await loadRules();
              } catch (error) {
                message.error(getApiErrorMessage(error, "차단 규칙 삭제에 실패했습니다."));
              }
            }}
          >
            <Button danger size="small">삭제</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const logColumns: ColumnsType<BlockedAttemptLog> = [
    { title: "차단된 팀원 이메일", dataIndex: "attempted_email", width: 280 },
    {
      title: "대회", dataIndex: "competition_id", width: 100,
      render: (value: number | null) => value == null ? "-" : `#${value}`,
    },
    { title: "IP", dataIndex: "ip_address", width: 170, render: (value: string | null) => value || "-" },
    { title: "시도 시각", dataIndex: "attempted_at", width: 190, render: formatDate },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Alert
        type="info"
        showIcon
        message={"현재 경진대회 #" + contestId + " 참가 차단 관리"}
        description="현재 대회 전용 규칙과 모든 대회에 적용되는 글로벌 규칙을 함께 관리할 수 있습니다."
      />
      <Tabs items={[
        {
          key: "rules", label: "차단 규칙",
          children: (
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Input
                  allowClear prefix={<SearchOutlined />} placeholder="이메일 또는 사유 검색"
                  value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)}
                  onPressEnter={() => { rulePagination.setPagination(1, ruleSize); setSearch(searchDraft.trim()); }}
                  style={{ maxWidth: 360 }}
                />
                <Button onClick={() => { rulePagination.setPagination(1, ruleSize); setSearch(searchDraft.trim()); }}>검색</Button>
                <Select<RuleFilterScope>
                  value={ruleScope}
                  onChange={(value) => { rulePagination.setPagination(1, ruleSize); setRuleScope(value); }}
                  style={{ width: 160 }}
                  options={[
                    { value: "all", label: "전체 규칙" },
                    { value: "contest", label: "현재 대회" },
                  ]}
                />
                <div style={{ flex: 1 }} />
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>차단 규칙 추가</Button>
              </div>
              <Table
                rowKey="id" loading={rulesLoading} columns={ruleColumns} dataSource={rules}
                scroll={{ x: 980 }}
                pagination={{
                  current: rulePage, pageSize: ruleSize, total: ruleTotal, showSizeChanger: true,
                  showTotal: (total) => `총 ${total}개`,
                  onChange: rulePagination.setPagination,
                }}
              />
            </Space>
          ),
        },
        {
          key: "logs", label: `차단 시도 로그 (${logTotal})`,
          children: (
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <Typography.Text strong>기간</Typography.Text>
                <DatePicker.RangePicker
                  onChange={(value) => {
                    logPagination.setPagination(1, logSize);
                    setDateRange(value
                      ? [
                          value[0]?.startOf("day").toISOString(),
                          value[1]?.endOf("day").toISOString(),
                        ]
                      : null);
                  }}
                />
                <Tag color="blue">대회 #{contestId}</Tag>
                <Button onClick={() => void loadLogs()}>새로고침</Button>
              </div>
              <Table
                rowKey="id" loading={logLoading} columns={logColumns} dataSource={logs}
                scroll={{ x: 760 }}
                pagination={{
                  current: logPage, pageSize: logSize, total: logTotal, showSizeChanger: true,
                  showTotal: (total) => `총 ${total}건`,
                  onChange: logPagination.setPagination,
                }}
              />
            </Space>
          ),
        },
      ]} />

      <Modal
        title={editing ? "차단 규칙 수정" : "차단 규칙 추가"}
        open={modalOpen} onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()} okText={editing ? "저장" : "추가"}
        cancelText="취소" confirmLoading={saving} destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveRule}
          onFinishFailed={handleFinishFailed}
        >
          <Form.Item name="competition_scope" label="적용 범위" rules={[{ required: true }]}>
            <Select disabled={Boolean(editing)} options={[
              { value: "contest", label: "현재 경진대회만" },
              { value: "global", label: "모든 경진대회" },
            ]} />
          </Form.Item>
          <Form.Item name="match_type" label="차단 유형" rules={[{ required: true }]}>
            <Select disabled={Boolean(editing)} options={[
              { value: "exact", label: "특정 이메일" },
              { value: "domain", label: "도메인 전체" },
            ]} />
          </Form.Item>
          <Form.Item
            name="email" label="이메일 또는 도메인"
            rules={[{ required: true, whitespace: true, message: "차단 대상을 입력해 주세요." }]}
            extra="도메인 차단은 example.com 형태로 입력해 주세요."
          >
            <Input disabled={Boolean(editing)} placeholder="user@example.com 또는 example.com" />
          </Form.Item>
          <Form.Item name="reason" label="관리자 사유" rules={[{ max: 500 }]}>
            <Input.TextArea rows={3} maxLength={500} showCount />
          </Form.Item>
          <Form.Item name="expires_at" label="만료 일시" extra="비워 두면 영구 차단됩니다.">
            <DatePicker showTime style={{ width: "100%" }} />
          </Form.Item>
          {editing ? (
            <Form.Item name="is_active" label="활성 상태" valuePropName="checked"><Switch /></Form.Item>
          ) : null}
        </Form>
      </Modal>
    </Space>
  );
}
