"use client";

import { useState } from "react";
import {
  Button,
  Card,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";

const { Text, Title } = Typography;
const { Search } = Input;

export type NoticeItem = {
  id: string;
  contest_id: number | null;
  contest_title?: string | null;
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
  keyword?: string;
  statusFilter?: "all" | "published" | "draft";
  total?: number;
  currentPage?: number;
  pageSize?: number;
  onKeywordChange?: (keyword: string) => void;
  onStatusFilterChange?: (status: "all" | "published" | "draft") => void;
  onPageChange?: (page: number, pageSize: number) => void;
};

export default function NoticeListTable({
  notices,
  loading = false,
  onCreate,
  onEdit,
  onDelete,
  keyword = "",
  statusFilter = "all",
  total = notices.length,
  currentPage = 1,
  pageSize = 10,
  onKeywordChange,
  onStatusFilterChange,
  onPageChange,
}: Props) {
  const [searchValue, setSearchValue] = useState(keyword);

  const columns: ColumnsType<NoticeItem> = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 80,
      render: (value) => <Text code>{value}</Text>,
    },
    {
      title: "제목",
      dataIndex: "title",
      key: "title",
      ellipsis: true,
      render: (value: string) => (
        <Text strong style={{ display: "block" }} ellipsis={{ tooltip: value }}>
          {value}
        </Text>
      ),
    },
    {
      title: "경진대회",
      dataIndex: "contest_title",
      key: "contest",
      width: 180,
      ellipsis: true,
      render: (value: string | null | undefined, record) =>
        record.contest_id == null ? (
          <Tag color="blue">전역</Tag>
        ) : (
          <Text ellipsis={{ tooltip: value ?? `#${record.contest_id}` }}>
            {value ?? `#${record.contest_id}`}
          </Text>
        ),
    },
    {
      title: "상태",
      dataIndex: "is_published",
      key: "is_published",
      width: 90,
      render: (value: boolean) =>
        value ? <Tag color="green">공개</Tag> : <Tag>비공개</Tag>,
    },
    {
      title: "생성일",
      dataIndex: "created_at",
      key: "created_at",
      width: 140,
      render: (value: string) => dayjs(value).format("YYYY-MM-DD HH:mm"),
    },
    {
      title: "수정일",
      dataIndex: "updated_at",
      key: "updated_at",
      width: 140,
      render: (value: string) => dayjs(value).format("YYYY-MM-DD HH:mm"),
    },
    {
      title: "관리",
      key: "actions",
      width: 130,
      render: (_, record) => (
        <Space size={8}>
          <Button size="small" onClick={() => onEdit?.(record)}>
            수정
          </Button>
          <Popconfirm
            title="공지사항을 삭제할까요?"
            okText="삭제"
            cancelText="취소"
            onConfirm={() => onDelete?.(record)}
          >
            <Button size="small" danger>
              삭제
            </Button>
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
          flexWrap: "wrap",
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

      <Space
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 16,
          flexWrap: "wrap",
        }}
        size={12}
      >
        <Space wrap>
          <Search
            placeholder="공지 제목 검색"
            allowClear
            value={searchValue}
            onChange={(event) => {
              const value = event.target.value;
              setSearchValue(value);
              if (!value) {
                onKeywordChange?.("");
              }
            }}
            onSearch={(value) => onKeywordChange?.(value)}
            style={{ width: 260 }}
          />
          <Select
            value={statusFilter}
            onChange={onStatusFilterChange}
            style={{ width: 140 }}
            options={[
              { label: "전체", value: "all" },
              { label: "공개", value: "published" },
              { label: "비공개", value: "draft" },
            ]}
          />
        </Space>

        <Text type="secondary">총 {total}건</Text>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={notices}
        pagination={{
          current: currentPage,
          pageSize,
          total,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50],
        }}
        onChange={(pagination) => {
          onPageChange?.(
            pagination.current ?? 1,
            pagination.pageSize ?? pageSize
          );
        }}
        tableLayout="fixed"
      />
    </Card>
  );
}
