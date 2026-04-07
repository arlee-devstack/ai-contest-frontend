"use client";

import { useRouter } from "next/navigation";
import { App, Spin } from "antd";
import QnaList from "@/components/qna/QnaList";
import { useQnaList } from "@/lib/queries/useQnaList";

export default function GlobalQnaPage() {
  const router = useRouter();
  const { message } = App.useApp();

  const { data, isLoading, isError, error } = useQnaList(null);

  if (isError) {
    message.error(error instanceof Error ? error.message : "QnA를 불러오지 못했습니다.");
  }

  if (isLoading && !data) {
    return (
      <div style={{ padding: 80, display: "flex", justifyContent: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <QnaList
      title="문의"
      description="플랫폼 이용, 계정, 업로드, 시스템 관련 문의를 남길 수 있습니다."
      items={data ?? []}
      loading={isLoading}
      onCreate={() => router.push("/qna/new")}
      onClickRow={(item) => router.push(`/qna/${item.id}`)}
    />
  );
}