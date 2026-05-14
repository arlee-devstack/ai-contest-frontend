"use client";

import { App } from "antd";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import NoticeEditorForm from "@/components/admin/notices/NoticeEditorForm";
import { createNotice } from "@/lib/api/notice.client";

export default function NoticeCreatePage() {
  const { message } = App.useApp();
  const router = useRouter();

  const createMutation = useMutation({
    mutationFn: createNotice,
    onSuccess: () => {
      message.success("공지사항을 생성했습니다.");
      router.push("/admin/notices");
    },
    onError: (error) => {
      const nextMessage =
        error instanceof Error ? error.message : "공지사항 생성에 실패했습니다.";
      message.error(nextMessage);
    },
  });

  return (
    <div style={{ padding: 8 }}>
      <NoticeEditorForm
        mode="create"
        onSubmit={(values) => {
          createMutation.mutate(values);
        }}
        onCancel={() => router.push("/admin/notices")}
        submitting={createMutation.isPending}
      />
    </div>
  );
}
