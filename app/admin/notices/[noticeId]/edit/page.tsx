"use client";

import { App, Spin } from "antd";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import NoticeEditorForm from "@/components/admin/notices/NoticeEditorForm";
import { getAdminNotice, updateNotice } from "@/lib/api/notice.client";

export default function NoticeEditPage() {
  const { message } = App.useApp();
  const params = useParams();
  const router = useRouter();
  const noticeId = params.noticeId as string;

  const { data, isLoading } = useQuery({
    queryKey: ["admin-notice-detail", noticeId],
    queryFn: () => getAdminNotice(noticeId),
    enabled: !!noticeId,
  });

  const updateMutation = useMutation({
    mutationFn: (values: {
      contest_id: number;
      title: string;
      content_html: string;
      is_published: boolean;
      files?: File[];
    }) => updateNotice(noticeId, values),
    onSuccess: () => {
      message.success("공지사항을 수정했습니다.");
      router.push("/admin/notices");
    },
    onError: (error) => {
      const nextMessage =
        error instanceof Error ? error.message : "공지사항 수정에 실패했습니다.";
      message.error(nextMessage);
    },
  });

  if (isLoading || !data) {
    return (
      <div style={{ padding: 40, display: "flex", justifyContent: "center" }}>
        <Spin />
      </div>
    );
  }

  return (
    <div style={{ padding: 8 }}>
      <NoticeEditorForm
        mode="edit"
        initialValues={{
          contest_id: data.contest_id,
          title: data.title,
          content_html: data.content_html,
          attachments_json: data.attachments_json,
        }}
        onSubmit={(values) => {
          updateMutation.mutate(values);
        }}
        onCancel={() => router.push("/admin/notices")}
        submitting={updateMutation.isPending}
      />
    </div>
  );
}
