"use client";

import {
  Button,
  Card,
  Col,
  Input,
  Modal,
  Row,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import type { TablePaginationConfig } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";
import {
  createAdminContest,
  listAdminContests,
  uploadKubeflowSample,
  type AdminContestRow,
  type ContestWritePayload,
} from "@/lib/api/admin.client";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import ContestForm from "@/components/admin/ContestForm";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

type Row = AdminContestRow;

export default function ContestList() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [summaryRows, setSummaryRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const { page, pageSize, setPagination } = useUrlPagination();

  const router = useRouter();

  const createMutation = useMutation({
    mutationFn: async ({ payload, sampleFile }: { payload: ContestWritePayload; sampleFile?: File }) => {
      const contest = await createAdminContest(payload);
      if (sampleFile) await uploadKubeflowSample(contest.id, sampleFile);
      return contest;
    },
    onSuccess: () => {
      message.success("경진대회를 생성했습니다.");
      setCreateOpen(false);
      void fetchData({ current: page });
      void fetchSummary();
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
    const current = next?.current ?? page;
    const nextPageSize = next?.pageSize ?? pageSize;

    setLoading(true);
    try {
      const res = await listAdminContests({
        q: q || undefined,
        page: current,
        pageSize: nextPageSize,
      });
      setRows(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    const res = await listAdminContests({
      page: 1,
      pageSize: 10000,
    });
    setSummaryRows(res.items);
  };

  useEffect(() => {
    fetchData({ current: page, pageSize });
    void fetchSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSearch = () => {
    setPagination(1, pageSize);
    void fetchData({ current: 1, pageSize });
  };

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">전체 대회</Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 0" }}>
              {summaryRows.length}
            </Typography.Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">진행중</Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 0" }}>
              {summaryRows.filter((row) => row.status === "ONGOING").length}
            </Typography.Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">예정</Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 0" }}>
              {summaryRows.filter((row) => row.status === "UPCOMING").length}
            </Typography.Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card>
            <Typography.Text type="secondary">종료</Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 0" }}>
              {summaryRows.filter((row) => row.status === "ENDED").length}
            </Typography.Title>
          </Card>
        </Col>
      </Row>

      <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: 24 }}>
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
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
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
          }}
          onChange={(p) => {
            setPagination(p.current ?? 1, p.pageSize ?? pageSize);
            void fetchData(p);
          }}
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
            onSubmit={(payload, sampleFile) => createMutation.mutate({ payload, sampleFile })}
            onCancel={() => setCreateOpen(false)}
          />
        </Modal>
      </Card>
    </Space>
  );
}
