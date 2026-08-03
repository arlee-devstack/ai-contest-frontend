"use client";

import { useMemo, useState } from "react";
import { Button, Input, Select, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import type { QnaQuestionListItem, QnaStatus } from "@/lib/api/qna.client";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

const { Title, Text } = Typography;
const { Search } = Input;

type Props = {
  title?: string;
  description?: string;
  items: QnaQuestionListItem[];
  loading?: boolean;
  onCreate?: () => void;
  onClickRow?: (item: QnaQuestionListItem) => void;
};

type FilterStatus = "ALL" | QnaStatus;

export default function QnaList({
  title = "QnA",
  description,
  items,
  loading = false,
  onCreate,
  onClickRow,
}: Props) {
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const { page, pageSize, setPagination, resetPage } = useUrlPagination();

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchedKeyword =
        !keyword.trim() ||
        item.title.toLowerCase().includes(keyword.trim().toLowerCase());

      const matchedStatus =
        statusFilter === "ALL" ? true : item.status === statusFilter;

      return matchedKeyword && matchedStatus;
    });
  }, [items, keyword, statusFilter]);

  const columns: ColumnsType<QnaQuestionListItem> = [
    {
      title: "제목",
      dataIndex: "title",
      render: (_value, record) => (
        <Space size={8} wrap>
          <Text strong>{record.title}</Text>
          {record.is_private && <Tag color="orange">비공개</Tag>}
          {record.status === "OPEN" && <Tag>답변대기</Tag>}
          {record.status === "ANSWERED" && <Tag color="green">답변완료</Tag>}
          {record.status === "CLOSED" && <Tag color="default">종료</Tag>}
        </Space>
      ),
    },
    {
      title: "작성자",
      dataIndex: "author_display_name",
      width: 140,
      align: "center",
    },
    {
      title: "작성일",
      dataIndex: "created_at",
      width: 180,
      align: "center",
      render: (value: string) => dayjs(value).format("YYYY.MM.DD HH:mm"),
    },
  ];

  return (
    <div
      style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "56px 24px 80px",
      }}
    >
      <div style={{ marginBottom: 24 }}>
        <Title level={1} style={{ marginBottom: 8 }}>
          {title}
        </Title>
        {description ? (
          <Text style={{ fontSize: 16, color: "#666" }}>{description}</Text>
        ) : null}
      </div>

      <div
        style={{
          background: "#fff",
          borderRadius: 24,
          padding: 28,
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
          border: "1px solid #f0f0f0",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <Space size={12} wrap style={{ flex: 1 }}>
            <Search
              allowClear
              placeholder="제목으로 검색"
              onSearch={(value) => {
                setKeyword(value);
                resetPage();
              }}
              onChange={(e) => {
                setKeyword(e.target.value);
                resetPage();
              }}
              style={{ width: 320 }}
            />

            <Select<FilterStatus>
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value);
                resetPage();
              }}
              style={{ width: 150 }}
              options={[
                { label: "전체 상태", value: "ALL" },
                { label: "답변대기", value: "OPEN" },
                { label: "답변완료", value: "ANSWERED" },
                { label: "종료", value: "CLOSED" },
              ]}
            />
          </Space>

          <Button type="primary" size="large" onClick={onCreate}>
            질문 작성
          </Button>
        </div>

        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={filteredItems}
          locale={{ emptyText: "질문이 없습니다." }}
          pagination={{
            current: page,
            pageSize,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            onChange: setPagination,
          }}
          onRow={(record) => ({
            onClick: () => onClickRow?.(record),
            style: { cursor: "pointer" },
          })}
        />
      </div>
    </div>
  );
}
