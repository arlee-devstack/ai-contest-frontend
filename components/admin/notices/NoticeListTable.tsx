"use client";

import { Button, Card, Popconfirm, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";

const { Text, Title } = Typography;

export type NoticeItem = {
  id: string;
  title: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

type Props = {
  notices: NoticeItem[];
  loading?: boolean;
  onCreate?: () => void;
  onEdit?: (notice: NoticeItem) => void;
  onDelete?: (notice: NoticeItem) => void;
};

export default function NoticeListTable({
  notices,
  loading = false,
  onCreate,
  onEdit,
  onDelete,
}: Props) {
  const columns: ColumnsType<NoticeItem> = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 100,
      render: (value) => <Text code>{value}</Text>,
    },
    {
      title: "제목",
      dataIndex: "title",
      key: "title",
      ellipsis: true,
      render: (value) => (
        <Text strong style={{ display: "block" }}>
          {value}
        </Text>
      ),
    },
    {
      title: "상태",
      dataIndex: "is_published",
      key: "is_published",
      width: 120,
      render: (value: boolean) =>
        value ? <Tag color="green">공개</Tag> : <Tag>비공개</Tag>,
    },
    {
      title: "생성일",
      dataIndex: "created_at",
      key: "created_at",
      width: 180,
    },
    {
      title: "수정일",
      dataIndex: "updated_at",
      key: "updated_at",
      width: 180,
    },
    {
      title: "관리",
      key: "actions",
      width: 180,
      render: (_, record) => (
        <Space>
          <Button onClick={() => onEdit?.(record)}>수정</Button>
          <Popconfirm
            title="공지사항을 삭제할까요?"
            okText="삭제"
            cancelText="취소"
            onConfirm={() => onDelete?.(record)}
          >
            <Button danger>삭제</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      styles={{
        body: {
          padding: 24,
        },
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 20,
          gap: 16,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            공지사항 관리
          </Title>
          <Text type="secondary">
            등록된 공지사항을 확인하고 새 공지를 작성할 수 있습니다.
          </Text>
        </div>

        <Button type="primary" size="large" onClick={onCreate}>
          공지 작성
        </Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={notices}
        pagination={{ pageSize: 10 }}
        tableLayout="fixed"
      />
    </Card>
  );
}