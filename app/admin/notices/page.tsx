"use client";

import { message, Popconfirm } from "antd";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import NoticeListTable from "@/components/admin/notices/NoticeListTable";
import { deleteNotice } from "@/lib/api/notice.client";
import { useNoticeList } from "@/lib/queries/useNoticeList";

export default function NoticeListPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading } = useNoticeList();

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
      title: item.title,
      is_published: item.is_published,
      created_at: item.created_at,
      updated_at: item.updated_at,
    })) ?? [];

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <NoticeListTable
        loading={isLoading}
        notices={notices}
        onCreate={() => router.push("/admin/notices/new")}
        onEdit={(notice) => router.push(`/admin/notices/${notice.id}/edit`)}
        onDelete={(notice) => deleteMutation.mutate(Number(notice.id))}
      />
    </div>
  );
}