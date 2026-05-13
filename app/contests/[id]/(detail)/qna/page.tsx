"use client";

import { useRouter, useParams } from "next/navigation";
import { App, Spin } from "antd";
import QnaList from "@/components/qna/QnaList";
import { useQnaList } from "@/lib/queries/useQnaList";
import { useContest } from "@/lib/queries/useContest";

export default function ContestQnaPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const contestIdParam = Number.parseInt(params.id, 10);
  const { message } = App.useApp();

  const {
    data: contest,
    isLoading: contestLoading,
    isError: contestError,
    error: contestErrorObj,
  } = useContest(contestIdParam);

  const contestId = contest?.id ?? null;

  const {
    data: qnaItems,
    isLoading: qnaLoading,
    isError: qnaError,
    error: qnaErrorObj,
  } = useQnaList(contestId);

  if (contestError) {
    message.error(
      contestErrorObj instanceof Error
        ? contestErrorObj.message
        : "대회 정보를 불러오지 못했습니다."
    );
  }

  if (qnaError) {
    message.error(
      qnaErrorObj instanceof Error
        ? qnaErrorObj.message
        : "QnA를 불러오지 못했습니다."
    );
  }

  if (contestLoading || !contest) {
    return (
      <div style={{ padding: 80, display: "flex", justifyContent: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <QnaList
      title="QnA"
      description={`${contest.title}와 관련된 질문을 남길 수 있습니다.`}
      items={qnaItems ?? []}
      loading={qnaLoading}
      onCreate={() => router.push(`/contests/${contestIdParam}/qna/new`)}
      onClickRow={(item) => router.push(`/contests/${contestIdParam}/qna/${item.id}`)}
    />
  );
}
