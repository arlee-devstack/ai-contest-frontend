"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, DatePicker, Form, Input, Modal, Space, Spin, Switch, Tag, Typography, message } from "antd";
import dayjs, { Dayjs } from "dayjs";
import localeData from "dayjs/plugin/localeData";
import weekday from "dayjs/plugin/weekday";
import { getAdminMaintenance, updateAdminMaintenance, type MaintenanceAdmin } from "@/lib/api/maintenance.client";

dayjs.extend(weekday);
dayjs.extend(localeData);

const { Paragraph, Text, Title } = Typography;

type FormValues = {
  enabled: boolean;
  starts_at: Dayjs | null;
  ends_at: Dayjs | null;
  title: string;
  message: string;
};

const statusMeta = {
  NORMAL: { color: "green", label: "정상 운영" },
  SCHEDULED: { color: "blue", label: "점검 예정" },
  MAINTENANCE: { color: "orange", label: "점검 중" },
} as const;

export default function AdminMaintenancePage() {
  const [form] = Form.useForm<FormValues>();
  const [setting, setSetting] = useState<MaintenanceAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminMaintenance();
      setSetting(data);
      form.setFieldsValue({
        enabled: data.enabled,
        starts_at: data.starts_at ? dayjs(data.starts_at) : null,
        ends_at: data.ends_at ? dayjs(data.ends_at) : null,
        title: data.title,
        message: data.message,
      });
    } catch (error) {
      message.error(error instanceof Error ? error.message : "점검 설정을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [form]);

  useEffect(() => { void load(); }, [load]);

  const save = async (values: FormValues) => {
    if (values.starts_at && values.ends_at && !values.starts_at.isBefore(values.ends_at)) {
      message.error("점검 시작 시간은 종료 시간보다 빨라야 합니다.");
      return;
    }
    if (values.enabled && !setting?.enabled) {
      const confirmed = await new Promise<boolean>((resolve) => {
        Modal.confirm({
          title: "점검 모드를 활성화하시겠습니까?",
          content: "관리자 외 사용자의 서비스 접근이 즉시 차단됩니다.",
          okText: "활성화",
          cancelText: "취소",
          okButtonProps: { danger: true },
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        });
      });
      if (!confirmed) return;
    }
    setSaving(true);
    try {
      const updated = await updateAdminMaintenance({
        enabled: values.enabled,
        starts_at: values.starts_at?.toISOString() ?? null,
        ends_at: values.ends_at?.toISOString() ?? null,
        title: values.title.trim(),
        message: values.message.trim(),
      });
      setSetting(updated);
      message.success("점검 설정을 저장했습니다.");
    } catch (error) {
      message.error(error instanceof Error ? error.message : "저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ minHeight: 320, display: "grid", placeItems: "center" }}><Spin size="large" /></div>;
  const meta = statusMeta[setting?.status ?? "NORMAL"];

  return (
    <Space orientation="vertical" size={24} style={{ width: "100%" }}>
      <div>
        <Title level={2} style={{ marginBottom: 8 }}>시스템 점검 관리</Title>
        <Paragraph type="secondary">예약 점검을 설정하거나 일반 사용자 접근을 즉시 차단합니다.</Paragraph>
      </div>
      <Alert type="warning" showIcon title="점검 모드를 활성화하면 관리자 외 사용자의 모든 주요 API 접근이 차단됩니다." />
      <Card title={<Space>현재 상태 <Tag color={meta.color}>{meta.label}</Tag></Space>}>
        <Space orientation="vertical">
          <Text>마지막 수정자: {setting?.updated_by ?? "-"}</Text>
          <Text>마지막 수정 시각: {setting?.updated_at ? dayjs(setting.updated_at).format("YYYY-MM-DD HH:mm:ss") : "-"}</Text>
        </Space>
      </Card>
      <Card>
        <Form form={form} layout="vertical" onFinish={save} initialValues={{ enabled: false }}>
          <Form.Item name="enabled" label="즉시 점검 모드" valuePropName="checked"><Switch checkedChildren="활성" unCheckedChildren="비활성" /></Form.Item>
          <Space size={16} wrap>
            <Form.Item name="starts_at" label="점검 시작 시간"><DatePicker showTime format="YYYY-MM-DD HH:mm" /></Form.Item>
            <Form.Item name="ends_at" label="종료 예정 시간"><DatePicker showTime format="YYYY-MM-DD HH:mm" /></Form.Item>
          </Space>
          <Form.Item name="title" label="안내 제목" rules={[{ required: true, whitespace: true }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="message" label="안내 메시지" rules={[{ required: true, whitespace: true }]}><Input.TextArea rows={6} maxLength={5000} showCount /></Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>설정 저장</Button>
        </Form>
      </Card>
    </Space>
  );
}
