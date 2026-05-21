"use client";

import { useState } from "react";
import { App, Card, Col, Row, Space, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import NoticeListTable from "@/components/admin/notices/NoticeListTable";
import { deleteNotice, getAdminNotices } from "@/lib/api/notice.client";
import { useNoticeList } from "@/lib/queries/useNoticeList";
import { listAdminContests } from "@/lib/api/admin.client";

export default function NoticeListPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const pageSize = 10;
  const { data, isLoading } = useNoticeList({
    page,
    page_size: pageSize,
    search: keyword || undefined,
    status: statusFilter,
  });
  const { data: summaryData } = useQuery({
    queryKey: ["admin-notices", "summary"],
    queryFn: () => getAdminNotices({ page: 1, page_size: 10000 }),
  });
  const { data: contestsData } = useQuery({
    queryKey: ["admin-contests", "notice-contest-map"],
    queryFn: () => listAdminContests({ page: 1, pageSize: 10000 }),
  });

  const contestTitleById = new Map(
    (contestsData?.items ?? []).map((contest) => [contest.id, contest.title])
  );

  const deleteMutation = useMutation({
    mutationFn: (noticeId: number) => deleteNotice(noticeId),
    onSuccess: () => {
      message.success("공지사항을 삭제했습니다.");
      queryClient.invalidateQueries({ queryKey: ["admin-notices"] });
    },
    onError: () => {
      message.error("공지사항 삭제에 실패했습니다.");
    },
  });

  const notices =
    data?.items.map((item) => ({
      id: String(item.id),
      contest_id: item.contest_id,
      contest_title:
        item.contest_title ??
        (item.contest_id == null ? null : contestTitleById.get(item.contest_id) ?? null),
      title: item.title,
      is_published: item.is_published,
      created_at: item.created_at,
      updated_at: item.updated_at,
    })) ?? [];
  const summaryItems = summaryData?.items ?? [];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%", maxWidth: 1200 }}>
      <NoticeListTable
        loading={isLoading}
        notices={notices}
        keyword={keyword}
        statusFilter={statusFilter}
        total={data?.total ?? 0}
        currentPage={page}
        pageSize={pageSize}
        onKeywordChange={(value) => {
          setKeyword(value.trim());
          setPage(1);
        }}
        onStatusFilterChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        onPageChange={setPage}
        onCreate={() => router.push("/admin/notices/new")}
        onEdit={(notice) => router.push(`/admin/notices/${notice.id}/edit`)}
        onDelete={(notice) => deleteMutation.mutate(Number(notice.id))}
      />
    </Space>
  );
}
