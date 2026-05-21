"use client";

import { Col, Row, Typography, message } from "antd";
import { useEffect, useMemo, useState } from "react";
import PrelimQuizCard from "./PrelimQuizCard";
import PrelimQuizFormModal from "./PrelimQuizFormModal";
import type { PrelimQuiz, PrelimQuizKind } from "./types";
import {
  createPrelimQuiz,
  createPrelimQuestion,
  listPrelimQuizzes,
  listPrelimQuestions,
  updatePrelimQuiz,
} from "@/lib/api/prelim.client";

const { Title, Paragraph } = Typography;

interface Props {
  contestId: number;
}

type QuizModalState = {
  open: boolean;
  mode: "create" | "edit";
  kind: PrelimQuizKind;
};

const initialMockQuizzes: Record<PrelimQuizKind, PrelimQuiz | null> = {
  AI: null,
  AEROSPACE: null,
};

function uiKindToApiType(kind: PrelimQuizKind): "AI" | "SPACE" {
  return kind === "AI" ? "AI" : "SPACE";
}

function apiTypeToUiKind(type: "AI" | "SPACE"): PrelimQuizKind {
  return type === "AI" ? "AI" : "AEROSPACE";
}

export default function PrelimQuizPanel({ contestId }: Props) {
  const [quizzes, setQuizzes] =
    useState<Record<PrelimQuizKind, PrelimQuiz | null>>(initialMockQuizzes);

  const [modalState, setModalState] = useState<QuizModalState>({
    open: false,
    mode: "create",
    kind: "AI",
  });

  const selectedQuiz = useMemo(() => {
    return quizzes[modalState.kind];
  }, [quizzes, modalState.kind]);

  const openCreateModal = (kind: PrelimQuizKind) => {
    setModalState({ open: true, mode: "create", kind });
  };

  const openEditModal = (kind: PrelimQuizKind) => {
    setModalState({ open: true, mode: "edit", kind });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, open: false }));
  };

  const loadQuizzes = async () => {
    try {
      const quizList = await listPrelimQuizzes(contestId);

      const next: Record<PrelimQuizKind, PrelimQuiz | null> = {
        AI: null,
        AEROSPACE: null,
      };

      for (const quiz of quizList) {
        const questions = await listPrelimQuestions(contestId, quiz.id);
        const kind = apiTypeToUiKind(quiz.quiz_type);

        next[kind] = {
          id: quiz.id,
          kind,
          title: quiz.title,
          description: quiz.description ?? "",
          status:
            quiz.title?.trim() &&
              (quiz.description ?? "").trim() &&
              questions.length > 0
              ? "COMPLETED"
              : "DRAFT",
          updatedAt: quiz.updated_at,
          questions: questions.map((q) => ({
            id: String(q.id),
            question_text: q.question_text,
            image_key: q.image_key ?? null,
            image_url: q.image_url ?? null,
            order_no: q.order_no,
            is_active: q.is_active ?? true,
            choices: q.choices.map((c) => ({
              id: String(c.id),
              choice_text: c.choice_text,
              order_no: c.order_no,
              is_correct: c.is_correct,
            })),
          })),
        };
      }

      setQuizzes(next);
    } catch (e: any) {
      message.error(e?.message || "퀴즈 목록을 불러오지 못했습니다.");
    }
  };

  useEffect(() => {
    void loadQuizzes();
  }, [contestId]);

  const handleSaveQuiz = async (quiz: PrelimQuiz) => {
    try {
      let quizId = quiz.id;

      if (!quizId) {
        const created = await createPrelimQuiz(contestId, {
          quiz_type: uiKindToApiType(quiz.kind),
          title: quiz.title,
          description: quiz.description,
          is_active: true,
          questions: quiz.questions.map((question, qIdx) => ({
            question_text: question.question_text,
            image_key: question.image_key ?? null,
            image_url: question.image_url ?? null,
            order_no: question.order_no ?? qIdx + 1,
            choices: question.choices.map((choice, cIdx) => ({
              choice_text: choice.choice_text,
              order_no: choice.order_no ?? cIdx + 1,
              is_correct: choice.is_correct,
            })),
          })),
        });

        quizId = created.id;
      } else {
        await updatePrelimQuiz(contestId, quizId, {
          title: quiz.title,
          description: quiz.description,
          is_active: true,
          questions: quiz.questions.map((question, qIdx) => ({
            id: question.id ? Number(question.id) : undefined,
            question_text: question.question_text,
            image_key: question.image_key ?? null,
            image_url: question.image_url ?? null,
            order_no: question.order_no ?? qIdx + 1,
            is_active: question.is_active ?? true,
            choices: question.choices.map((choice, cIdx) => ({
              id: choice.id ? Number(choice.id) : undefined,
              choice_text: choice.choice_text,
              order_no: choice.order_no ?? cIdx + 1,
              is_correct: choice.is_correct,
            })),
          })),
        });
      }

      await loadQuizzes();

      message.success(
        quiz.kind === "AI"
          ? "AI 퀴즈가 저장되었습니다."
          : "항공우주 퀴즈가 저장되었습니다."
      );

      closeModal();
    } catch (e: any) {
      console.error(e);
      message.error(e?.payload?.detail || e?.message || "퀴즈 저장에 실패했습니다.");
    }
  };

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <Title level={4} style={{ marginBottom: 8 }}>
          예선 퀴즈 관리
        </Title>
        <Paragraph type="secondary" style={{ marginBottom: 0 }}>
          경진대회 #{contestId}의 AI 퀴즈와 항공우주 퀴즈를 생성하거나 수정할 수 있습니다.
        </Paragraph>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <PrelimQuizCard
            quizTypeLabel="AI 퀴즈"
            quiz={quizzes.AI}
            onClickCreate={() => openCreateModal("AI")}
            onClickEdit={() => openEditModal("AI")}
          />
        </Col>

        <Col xs={24} md={12}>
          <PrelimQuizCard
            quizTypeLabel="항공우주 퀴즈"
            quiz={quizzes.AEROSPACE}
            onClickCreate={() => openCreateModal("AEROSPACE")}
            onClickEdit={() => openEditModal("AEROSPACE")}
          />
        </Col>
      </Row>

      <PrelimQuizFormModal
        open={modalState.open}
        quizType={modalState.kind}
        initialValue={selectedQuiz}
        onCancel={closeModal}
        onSave={handleSaveQuiz}
      />
    </>
  );
}