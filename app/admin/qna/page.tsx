"use client";

import { useEffect, useMemo, useState } from "react";
import {
  App,
  Button,
  Card,
  Col,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deleteAdminQuestion,
  getAdminQnaList,
  type QnaQuestionListItem,
  type QnaStatus,
} from "@/lib/api/qna.client";
import { listAdminContests } from "@/lib/api/admin.client";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

const { Title, Text } = Typography;
const { Search } = Input;

function getStatusTag(status: QnaStatus) {
  switch (status) {
    case "OPEN":
      return <Tag>답변대기</Tag>;
    case "ANSWERED":
      return <Tag color="green">답변완료</Tag>;
    case "CLOSED":
      return <Tag color="red">종료</Tag>;
    default:
      return <Tag>{status}</Tag>;
  }
}

export default function AdminQnaPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | QnaStatus>("all");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const { page, pageSize, setPagination, resetPage } = useUrlPagination();

  const { data, isPending } = useQuery({
    queryKey: ["qna-list", null],
    queryFn: () => getAdminQnaList(),
  });
  const { data: contestsData } = useQuery({
    queryKey: ["admin-contests", "qna-contest-map"],
    queryFn: () => listAdminContests({ page: 1, pageSize: 10000 }),
  });

  const contestTitleById = useMemo(
    () =>
      new Map(
        (contestsData?.items ?? []).map((contest) => [
          contest.id,
          contest.title,
        ])
      ),
    [contestsData]
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const filtered = useMemo(() => {
    const list = data ?? [];

    return list.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.title.toLowerCase().includes(keyword.toLowerCase()) ||
        item.author_display_name.toLowerCase().includes(keyword.toLowerCase()) ||
        (
          item.contest_title ??
          (item.contest_id == null ? "" : contestTitleById.get(item.contest_id) ?? "")
        )
          .toLowerCase()
          .includes(keyword.toLowerCase());

      const matchStatus =
        statusFilter === "all" ? true : item.status === statusFilter;

      return matchKeyword && matchStatus;
    });
  }, [contestTitleById, data, keyword, statusFilter]);
  const allQuestions = data ?? [];

  const handleDelete = async (questionId: number) => {
    try {
      setDeletingId(questionId);
      await deleteAdminQuestion(questionId);

      queryClient.setQueryData<QnaQuestionListItem[] | undefined>(
        ["qna-list", null],
        (old) => old?.filter((item) => item.id !== questionId) ?? []
      );

      message.success("질문이 삭제되었습니다.");

      await queryClient.invalidateQueries({
        queryKey: ["qna-list"],
      });
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "질문 삭제에 실패했습니다."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const columns: ColumnsType<QnaQuestionListItem> = [
    {
      title: "제목",
      dataIndex: "title",
      key: "title",
      width: 200,
      ellipsis: true,
      render: (_, record) => (
        <Space size={6} style={{ minWidth: 0 }}>
          <Button
            type="link"
            style={{ padding: 0, maxWidth: 132 }}
            onClick={() => router.push(`/admin/qna/${record.id}`)}
          >
            <span
              style={{
                display: "inline-block",
                maxWidth: 132,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                verticalAlign: "bottom",
              }}
            >
              {record.title}
            </span>
          </Button>

          {record.is_private && <Tag color="gold">비공개</Tag>}
        </Space>
      ),
    },
    {
      title: "작성자",
      dataIndex: "author_display_name",
      key: "author_display_name",
      width: 90,
      ellipsis: true,
    },
    {
      title: "경진대회",
      key: "contest",
      width: 150,
      ellipsis: true,
      render: (_, record) =>
        record.contest_id == null ? (
          <Tag color="blue">전역</Tag>
        ) : (
          <Text
            ellipsis={{
              tooltip:
                record.contest_title ??
                contestTitleById.get(record.contest_id) ??
                `#${record.contest_id}`,
            }}
          >
            {record.contest_title ??
              contestTitleById.get(record.contest_id) ??
              `#${record.contest_id}`}
          </Text>
        ),
    },
    {
      title: "상태",
      dataIndex: "status",
      key: "status",
      width: 90,
      render: (value: QnaStatus) => getStatusTag(value),
    },
    {
      title: "작성일",
      dataIndex: "created_at",
      key: "created_at",
      width: 118,
      render: (value: string) => dayjs(value).format("YY-MM-DD HH:mm"),
    },
    {
      title: "액션",
      key: "actions",
      width: 68,
      render: (_, record) => (
        <Popconfirm
          title="질문을 삭제할까요?"
          description="질문과 연결된 답변도 함께 숨김 처리됩니다."
          okText="삭제"
          cancelText="취소"
          onConfirm={() => handleDelete(record.id)}
        >
          <Button danger size="small" loading={deletingId === record.id}>
            삭제
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <div>
        <Title level={3} style={{ marginBottom: 4 }}>
          QnA 관리
        </Title>
        <Text type="secondary">
          전체 질문을 확인하고 답변 또는 삭제할 수 있습니다.
        </Text>
      </div>

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} xl={8}>
          <Card>
            <Text type="secondary">전체 QnA</Text>
            <Title level={3} style={{ margin: "6px 0 0" }}>
              {allQuestions.length}
            </Title>
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card>
            <Text type="secondary">미답변</Text>
            <Title level={3} style={{ margin: "6px 0 0" }}>
              {allQuestions.filter((item) => item.status === "OPEN").length}
            </Title>
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card>
            <Text type="secondary">답변완료</Text>
            <Title level={3} style={{ margin: "6px 0 0" }}>
              {allQuestions.filter((item) => item.status === "ANSWERED").length}
            </Title>
          </Card>
        </Col>
      </Row>

      <Card styles={{ body: { padding: 20 } }}>
        <Space wrap size={12} style={{ marginBottom: 16 }}>
          <Search
            placeholder="제목 / 작성자 / 경진대회 검색"
            allowClear
            onSearch={setKeyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              resetPage();
            }}
            style={{ width: 260 }}
          />

          <Select
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              resetPage();
            }}
            style={{ width: 140 }}
            options={[
              { label: "전체 상태", value: "all" },
              { label: "답변대기", value: "OPEN" },
              { label: "답변완료", value: "ANSWERED" },
              { label: "종료", value: "CLOSED" },
            ]}
          />
        </Space>

        {mounted ? (
          <Table<QnaQuestionListItem>
            rowKey="id"
            loading={isPending}
            columns={columns}
            dataSource={filtered}
            locale={{ emptyText: "질문이 없습니다." }}
            pagination={{
              current: page,
              pageSize,
              showSizeChanger: true,
              pageSizeOptions: [10, 20, 50],
              onChange: setPagination,
            }}
            tableLayout="fixed"
          />
        ) : (
          <div style={{ height: 320 }} />
        )}
      </Card>
    </Space>
  );
}
