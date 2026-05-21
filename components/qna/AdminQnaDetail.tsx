// components/qna/AdminQnaDetail.tsx
"use client";

import { App, Button, Popconfirm, Space } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import QnaDetail from "@/components/qna/QnaDetail";
import AdminQnaAnswerForm from "@/components/qna/AdminQnaAnswerForm";
import type { QnaQuestionDetail } from "@/lib/api/qna.client";
import {
  createAdminAnswer,
  updateAdminAnswer,
  deleteAdminAnswer,
  deleteAdminQuestion,
} from "@/lib/api/qna.client";

type Props = {
  initialQna: QnaQuestionDetail;
  backHref?: string;
};

export default function AdminQnaDetail({ initialQna, backHref }: Props) {
  const { message } = App.useApp();
  const router = useRouter();
  const [qna, setQna] = useState<QnaQuestionDetail>(initialQna);
  const [submitting, setSubmitting] = useState(false);
  const [deletingQuestion, setDeletingQuestion] = useState(false);

  const getQnaDetailHref = (question: QnaQuestionDetail) =>
    question.contest_id == null
      ? `/qna/${question.id}`
      : `/contests/${question.contest_id}/qna/${question.id}`;

  const moveToQnaDetail = (question: QnaQuestionDetail) => {
    router.push(getQnaDetailHref(question));
    router.refresh();
  };

  const handleCreate = async (content: string) => {
    try {
      setSubmitting(true);
      const answer = await createAdminAnswer(qna.id, { content });

      const nextQna = {
        ...qna,
        status: "ANSWERED" as const,
        answer,
      };

      setQna(nextQna);
      message.success("답변이 등록되었습니다.");
      moveToQnaDetail(nextQna);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "답변 등록에 실패했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (content: string) => {
    try {
      setSubmitting(true);
      const answer = await updateAdminAnswer(qna.id, { content });

      const nextQna = {
        ...qna,
        status: "ANSWERED" as const,
        answer,
      };

      setQna(nextQna);
      message.success("답변이 수정되었습니다.");
      moveToQnaDetail(nextQna);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "답변 수정에 실패했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnswer = async () => {
    try {
      setSubmitting(true);
      await deleteAdminAnswer(qna.id);

      setQna((prev) => ({
        ...prev,
        status: "OPEN",
        answer: null,
      }));

      message.success("답변이 삭제되었습니다.");
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "답변 삭제에 실패했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = async () => {
    try {
      setDeletingQuestion(true);
      await deleteAdminQuestion(qna.id);
      message.success("질문이 삭제되었습니다.");
      router.push(backHref || "/admin/qna");
      router.refresh();
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "질문 삭제에 실패했습니다."
      );
    } finally {
      setDeletingQuestion(false);
    }
  };

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Space>
        <Popconfirm
          title="질문을 삭제할까요?"
          description="질문과 연결된 답변도 함께 숨김 처리됩니다."
          okText="삭제"
          cancelText="취소"
          onConfirm={handleDeleteQuestion}
        >
          <Button danger loading={deletingQuestion}>
            질문 삭제
          </Button>
        </Popconfirm>
      </Space>

      <QnaDetail qna={qna} backHref={backHref} showAnswer={false} />

      <AdminQnaAnswerForm
        initialContent={qna.answer?.content ?? null}
        loading={submitting}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        onDelete={handleDeleteAnswer}
      />
    </Space>
  );
}
