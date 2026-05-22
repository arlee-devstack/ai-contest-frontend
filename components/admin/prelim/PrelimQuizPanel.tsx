"use client";

import { Alert, Button, Card, Col, Row, Space, Typography, Upload, message } from "antd";
import { useEffect, useMemo, useState } from "react";
import PrelimQuizCard from "./PrelimQuizCard";
import PrelimQuizFormModal from "./PrelimQuizFormModal";
import PrelimLeaderboard from "@/components/contest/prelim/PrelimLeaderboard";
import type { PrelimQuiz, PrelimQuizKind } from "./types";
import { apiFetchClient } from "@/lib/api/apiFetch.client";
import {
  createPrelimQuiz,
  listPrelimQuizzes,
  listPrelimQuestions,
  updatePrelimQuiz,
} from "@/lib/api/prelim.client";

const { Title, Paragraph } = Typography;

interface Props {
  contestId: number;
}

type UploadPrelimLabelingScoresResponse = {
  contest_id: number;
  filename: string;
  imported_count: number;
  updated_count: number;
  skipped_count: number;
  errors: {
    row_number: number;
    reason: string;
  }[];
};

async function uploadPrelimLabelingScores(
  contestId: number,
  file: File
): Promise<UploadPrelimLabelingScoresResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetchClient<UploadPrelimLabelingScoresResponse>(
    `/api/proxy/admin/contests/${contestId}/prelim-labeling-scores/upload`,
    {
      method: "POST",
      body: formData,
    }
  );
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

  const [uploadingLabelingScores, setUploadingLabelingScores] = useState(false);
  const [labelingUploadResult, setLabelingUploadResult] =
    useState<UploadPrelimLabelingScoresResponse | null>(null);
  const [leaderboardVersion, setLeaderboardVersion] = useState(0);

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

  const handleUploadLabelingScores = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      message.warning(".xlsx 파일만 업로드해 주세요.");
      return;
    }

    setUploadingLabelingScores(true);

    try {
      const result = await uploadPrelimLabelingScores(contestId, file);
      setLabelingUploadResult(result);
      setLeaderboardVersion((prev) => prev + 1);
      message.success(
        `레이블링 점수 업로드 완료: ${result.imported_count}건 반영, ${result.updated_count}건 업데이트`
      );
    } catch (e: any) {
      console.error(e);
      message.error(
        e?.payload?.detail || e?.message || "레이블링 점수 업로드에 실패했습니다."
      );
    } finally {
      setUploadingLabelingScores(false);
    }
  };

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

      <Card title="레이블링 점수 업로드" style={{ marginTop: 16 }}>
        <Space orientation="vertical" size={12} style={{ width: "100%" }}>
          <Paragraph type="secondary" style={{ marginBottom: 0 }}>
            외부 레이블링 결과 .xlsx 파일을 업로드하면 팀장 이메일 기준으로 예선 LABELING 점수에 반영됩니다.
          </Paragraph>

          <Upload
            accept=".xlsx"
            beforeUpload={async (file) => {
              await handleUploadLabelingScores(file);
              return Upload.LIST_IGNORE;
            }}
            disabled={uploadingLabelingScores}
            showUploadList={false}
          >
            <Button type="primary" loading={uploadingLabelingScores}>
              레이블링 점수 업로드
            </Button>
          </Upload>

          {labelingUploadResult && (
            <Alert
              type={labelingUploadResult.errors.length > 0 ? "warning" : "success"}
              showIcon
              message={labelingUploadResult.filename + " 업로드 결과"}
              description={"반영 " + labelingUploadResult.imported_count + "건, 업데이트 " + labelingUploadResult.updated_count + "건, 건너뜀 " + labelingUploadResult.skipped_count + "건"}
            />
          )}
        </Space>
      </Card>

      <div style={{ marginTop: 16 }}>
        <PrelimLeaderboard
          key={leaderboardVersion}
          contestId={contestId}
          showMyTeam={false}
        />
      </div>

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