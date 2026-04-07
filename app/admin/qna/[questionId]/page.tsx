"use client";

import { Alert, Skeleton } from "antd";
import { useParams } from "next/navigation";
import { useQnaDetail } from "@/lib/queries/useQnaDetail";
import AdminQnaDetail from "@/components/qna/AdminQnaDetail";

export default function AdminQnaDetailPage() {
  const params = useParams();
  const questionId = Number(params.questionId);

  const { data, isPending, isError, error } = useQnaDetail(questionId);

  if (isPending) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        message="질문 상세 정보를 불러오지 못했습니다."
        description={error instanceof Error ? error.message : undefined}
      />
    );
  }

  return <AdminQnaDetail initialQna={data} backHref="/admin/qna" />;
}