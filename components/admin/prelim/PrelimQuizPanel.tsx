"use client";

import { Alert, Button, Col, Row, Typography, Upload, message } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import PrelimQuizCard from "./PrelimQuizCard";
import PrelimQuizFormModal from "./PrelimQuizFormModal";
import PrelimLeaderboard from "@/components/contest/prelim/PrelimLeaderboard";
import PrelimQuizAnalyticsPanel from "./PrelimQuizAnalyticsPanel";
import {
  DEFAULT_PRELIM_QUESTION_POINTS,
  DEFAULT_PRELIM_QUIZ_DURATION_SECONDS,
  positiveIntegerOr,
  type PrelimQuiz,
  type PrelimQuizKind,
} from "./types";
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

function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null) {
    const payload = error as { payload?: { detail?: unknown }; message?: unknown };
    if (typeof payload.payload?.detail === "string") return payload.payload.detail;
    if (typeof payload.message === "string") return payload.message;
  }
  return fallback;
}

function toExistingNumericId(id: string | undefined) {
  if (!id || !/^\d+$/.test(id)) return undefined;
  const parsed = Number(id);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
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

  const loadQuizzes = useCallback(async () => {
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
          duration_seconds: positiveIntegerOr(
            quiz.duration_seconds,
            DEFAULT_PRELIM_QUIZ_DURATION_SECONDS
          ),
          status:
            quiz.title?.trim() &&
              (quiz.description ?? "").trim() &&
              questions.length > 0
              ? "COMPLETED"
              : "DRAFT",
          updatedAt: quiz.updated_at,
          questions: [...questions].sort((a, b) => a.order_no - b.order_no).map((q) => ({
            id: String(q.id),
            question_text: q.question_text,
            image_key: q.image_key ?? null,
            image_url: q.image_url ?? null,
            order_no: q.order_no,
            points: positiveIntegerOr(
              q.points,
              DEFAULT_PRELIM_QUESTION_POINTS
            ),
            is_active: q.is_active ?? true,
            choices: [...q.choices].sort((a, b) => a.order_no - b.order_no).map((c) => ({
              id: String(c.id),
              choice_text: c.choice_text,
              order_no: c.order_no,
              is_correct: c.is_correct,
            })),
          })),
        };
      }

      setQuizzes(next);
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, "퀴즈 목록을 불러오지 못했습니다."));
    }
  }, [contestId]);

  useEffect(() => {
    void loadQuizzes();
  }, [loadQuizzes]);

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
    } catch (error: unknown) {
      console.error(error);
      message.error(getApiErrorMessage(error, "레이블링 점수 업로드에 실패했습니다."));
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
          duration_seconds: positiveIntegerOr(
            quiz.duration_seconds,
            DEFAULT_PRELIM_QUIZ_DURATION_SECONDS
          ),
          questions: quiz.questions.map((question, qIdx) => ({
            question_text: question.question_text,
            image_key: question.image_key ?? null,
            image_url: question.image_url ?? null,
            order_no: qIdx + 1,
            points: positiveIntegerOr(
              question.points,
              DEFAULT_PRELIM_QUESTION_POINTS
            ),
            choices: question.choices.map((choice, cIdx) => ({
              choice_text: choice.choice_text,
              order_no: cIdx + 1,
              is_correct: choice.is_correct,
            })),
          })),
        });

        quizId = created.id;
      } else {
        await updatePrelimQuiz(contestId, quizId, {
          title: quiz.title,
          description: quiz.description,
          duration_seconds: positiveIntegerOr(
            quiz.duration_seconds,
            DEFAULT_PRELIM_QUIZ_DURATION_SECONDS
          ),
          is_active: true,
          questions: quiz.questions.map((question, qIdx) => ({
            id: toExistingNumericId(question.id),
            question_text: question.question_text,
            image_key: question.image_key ?? null,
            image_url: question.image_url ?? null,
            order_no: qIdx + 1,
            points: positiveIntegerOr(
              question.points,
              DEFAULT_PRELIM_QUESTION_POINTS
            ),
            is_active: question.is_active ?? true,
            choices: question.choices.map((choice, cIdx) => ({
              id: toExistingNumericId(choice.id),
              choice_text: choice.choice_text,
              order_no: cIdx + 1,
              is_correct: choice.is_correct,
            })),
          })),
        });
      }

      await loadQuizzes();

      message.success(
        quiz.kind === "AI"
          ? "AI 퀴즈가 저장되었습니다."
          : "천문우주 퀴즈가 저장되었습니다."
      );

      closeModal();
    } catch (error: unknown) {
      console.error(error);
      message.error(getApiErrorMessage(error, "퀴즈 저장에 실패했습니다."));
    }
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 16,
          alignItems: "flex-start",
          marginBottom: 20,
        }}
      >
        <div>
          <Title level={4} style={{ marginBottom: 8 }}>
            예선 퀴즈 관리
          </Title>
          <Paragraph type="secondary" style={{ marginBottom: 0 }}>
            경진대회 #{contestId}의 AI 퀴즈와 천문우주 퀴즈를 생성하거나 수정할 수 있습니다.
          </Paragraph>
        </div>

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
      </div>

      {labelingUploadResult && (
        <Alert
          type={labelingUploadResult.errors.length > 0 ? "warning" : "success"}
          showIcon
          style={{ marginBottom: 16 }}
          message={labelingUploadResult.filename + " 업로드 결과"}
          description={
            "반영 " +
            labelingUploadResult.imported_count +
            "건, 업데이트 " +
            labelingUploadResult.updated_count +
            "건, 건너뜀 " +
            labelingUploadResult.skipped_count +
            "건"
          }
        />
      )}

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
            quizTypeLabel="천문우주 퀴즈"
            quiz={quizzes.AEROSPACE}
            onClickCreate={() => openCreateModal("AEROSPACE")}
            onClickEdit={() => openEditModal("AEROSPACE")}
          />
        </Col>
      </Row>

      <PrelimQuizAnalyticsPanel contestId={contestId} quizzes={quizzes} />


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
