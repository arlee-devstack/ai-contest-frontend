"use client";

import { Button, Card, Input, Space, Table, Typography } from "antd";
import type { TablePaginationConfig } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";
import { listAdminContests, type AdminContestRow } from "@/lib/api/admin.client";
import { useRouter } from "next/navigation";

type Row = AdminContestRow;

export default function ContestList() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [pagination, setPagination] = useState<TablePaginationConfig>({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
  });

  const router = useRouter();

  const columns = useMemo(
    () => [
      {
        title: "제목",
        dataIndex: "title",
        key: "title",
        render: (_: any, row: any) => (
          <div>
            <Typography.Text strong>{row.title}</Typography.Text>
            <div style={{ fontSize: 12, color: "#888" }}>{row.slug}</div>
          </div>
        ),
      },
      { title: "주관", dataIndex: "host", key: "host" },
      { title: "기간", dataIndex: "period", key: "period" },
      { title: "상금", dataIndex: "prize", key: "prize" },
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

          <Button type="primary" icon={<PlusOutlined />}>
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
          columns={columns as any}
          dataSource={rows}
          pagination={pagination}
          onChange={(p) => fetchData(p)}
          onRow={(record) => ({
            onClick: () => router.push(`/admin/contests/${record.id}`),
          })}
        />
      </Space>
    </Card>
  );
}