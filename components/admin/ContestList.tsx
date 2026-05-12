"use client";

import { Button, Card, Input, Modal, Space, Table, Tag, Typography, message } from "antd";
import type { TablePaginationConfig } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";
import {
  createAdminContest,
  listAdminContests,
  type AdminContestRow,
  type ContestWritePayload,
} from "@/lib/api/admin.client";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import ContestForm from "@/components/admin/ContestForm";

type Row = AdminContestRow;

export default function ContestList() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
  });

  const router = useRouter();

  const createMutation = useMutation({
    mutationFn: (payload: ContestWritePayload) => createAdminContest(payload),
    onSuccess: () => {
      message.success("경진대회를 생성했습니다.");
      setCreateOpen(false);
      void fetchData({ current: 1 });
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : "경진대회 생성에 실패했습니다.");
    },
  });

  const columns: ColumnsType<Row> = useMemo(
    () => [
      {
        title: "제목",
        dataIndex: "title",
        key: "title",
        render: (_value: string, row: Row) => (
          <div>
            <Typography.Text strong>{row.title}</Typography.Text>
            <div style={{ fontSize: 12, color: "#888" }}>{row.slug}</div>
          </div>
        ),
      },
      { title: "기간", dataIndex: "period", key: "period" },
      {
        title: "상태",
        dataIndex: "status",
        key: "status",
        width: 120,
        render: (value: Row["status"]) => value ?? "-",
      },
      {
        title: "활성",
        dataIndex: "is_active",
        key: "is_active",
        width: 100,
        render: (value: boolean) => (value ? <Tag color="green">활성</Tag> : <Tag>비활성</Tag>),
      },
    ],
    []
  );

  const fetchData = async (next?: Partial<TablePaginationConfig>) => {
    const current = next?.current ?? pagination.current ?? 1;
    const pageSize = next?.pageSize ?? pagination.pageSize ?? 10;

    setLoading(true);
    try {
      const res = await listAdminContests({
        q: q || undefined,
        page: current,
        pageSize,
      });
      setRows(res.items);
      setPagination((p) => ({ ...p, current, pageSize, total: res.total }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData({ current: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSearch = () => fetchData({ current: 1 });

  return (
    <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: 24 }}>
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Typography.Title level={3} style={{ margin: 0, flex: 1 }}>
            경진대회 목록
          </Typography.Title>

          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            대회 생성
          </Button>
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Input
            placeholder="검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onPressEnter={onSearch}
            style={{ maxWidth: 640 }}
          />
          <Button onClick={onSearch}>검색</Button>
        </div>

        <Table<Row>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={rows}
          pagination={pagination}
          onChange={(p) => fetchData(p)}
          onRow={(record) => ({
            onClick: () => router.push(`/admin/contests/${record.id}`),
          })}
        />
      </Space>

      <Modal
        title="경진대회 생성"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        width={900}
        destroyOnHidden
      >
        <ContestForm
          submitLabel="생성"
          submitting={createMutation.isPending}
          onSubmit={(payload) => createMutation.mutate(payload)}
          onCancel={() => setCreateOpen(false)}
        />
      </Modal>
    </Card>
  );
}
