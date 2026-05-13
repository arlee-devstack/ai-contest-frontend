"use client";

import { Alert, Skeleton } from "antd";
import { useParams } from "next/navigation";
import QnaDetail from "@/components/qna/QnaDetail";
import { useQnaDetail } from "@/lib/queries/useQnaDetail";

export default function ContestQnaDetailPage() {
  const params = useParams<{ id: string; questionId: string }>();
  const contestId = Number.parseInt(params.id, 10);
  const questionId = Number.parseInt(params.questionId, 10);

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

  return <QnaDetail qna={data} backHref={`/contests/${contestId}/qna`} />;
}
