"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Card, Result, Space, Spin, Typography } from "antd";
import { ClockCircleOutlined, ReloadOutlined, ToolOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useMaintenance } from "@/lib/queries/useMaintenance";

const { Paragraph, Text, Title } = Typography;

function formatPeriod(value: string | null) {
  return value ? dayjs(value).format("YYYY년 M월 D일 HH:mm") : null;
}

function remainingLabel(milliseconds: number) {
  if (milliseconds <= 0) return "점검 종료 여부를 확인하고 있습니다.";
  const totalMinutes = Math.ceil(milliseconds / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return `예상 종료까지 ${days ? `${days}일 ` : ""}${hours ? `${hours}시간 ` : ""}${minutes}분`;
}

export default function MaintenancePage() {
  const { data, isLoading, isError, refetch, isFetching } = useMaintenance();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((value) => value + 1000), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = useMemo(() => {
    if (!data?.ends_at) return null;
    return dayjs(data.ends_at).valueOf() - (dayjs(data.server_time).valueOf() + elapsed);
  }, [data, elapsed]);

  if (isLoading) {
    return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}><Spin size="large" /></div>;
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at top, #e8f2ff 0, #f6f8fb 48%, #eef2f6 100%)" }}>
      <Card style={{ width: "min(100%, 680px)", borderRadius: 24, boxShadow: "0 24px 64px rgba(0,65,144,.12)" }}>
        {isError || !data ? (
          <Result status="warning" title="점검 상태를 확인할 수 없습니다" subTitle="잠시 후 다시 시도해 주세요." extra={<Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>다시 확인</Button>} />
        ) : (
          <Space orientation="vertical" size={24} style={{ width: "100%", padding: "20px 12px" }} align="center">
            <div style={{ width: 72, height: 72, borderRadius: 24, background: "#e6f0fb", color: "#004190", display: "grid", placeItems: "center", fontSize: 34 }}><ToolOutlined /></div>
            <div style={{ textAlign: "center" }}>
              <Text strong style={{ color: "#1387c8" }}>SYSTEM MAINTENANCE</Text>
              <Title level={2} style={{ margin: "8px 0 0" }}>{data.title}</Title>
            </div>
            <Card size="small" style={{ width: "100%", background: "#f8fafc" }}>
              <Space orientation="vertical" size={8}>
                <Text strong><ClockCircleOutlined /> 점검 시간</Text>
                <Text>{formatPeriod(data.starts_at) ?? "즉시 시작"} ~ {formatPeriod(data.ends_at) ?? "종료 시간은 추후 안내 예정입니다."}</Text>
              </Space>
            </Card>
            <Paragraph style={{ whiteSpace: "pre-wrap", textAlign: "center", fontSize: 16, margin: 0 }}>{data.message}</Paragraph>
            {remaining !== null ? <Text strong style={{ color: "#004190", fontSize: 17 }}>{remainingLabel(remaining)}</Text> : null}
            <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>상태 다시 확인</Button>
          </Space>
        )}
      </Card>
    </main>
  );
}
