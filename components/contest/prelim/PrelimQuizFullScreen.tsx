"use client";

import {
  Layout,
  Card,
  Button,
  Row,
  Col,
  Typography,
  Space,
  message,
  Modal,
  Spin,
} from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStartPrelimQuiz } from "@/lib/queries/useStartPrelimQuiz";
import { useSavePrelimAnswer } from "@/lib/queries/useSavePrelimAnswer";
import { useSubmitPrelimQuiz } from "@/lib/queries/useSubmitPrelimQuiz";
import { usePrelimQuizTimer } from "@/lib/hooks/usePrelimQuizTimer";
import { useContest } from "@/lib/queries/useContest";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useAuth } from "@/lib/useAuth";
import { getApiErrorCode, getApiErrorMessage, showApiError } from "@/lib/api/errors";
import {
  getPrelimQuizAccess,
  getPrelimQuizSubmission,
  normalizePrelimQuizStartResponse,
} from "@/lib/api/prelimQuiz.client";
import type {
  QuizType,
  StudentPrelimQuizStartResponse,
} from "./types";
import PrelimQuizHeader from "./PrelimQuizHeader";
import PrelimQuizQuestionCard from "./PrelimQuizQuestionCard";
import PrelimQuizSidebar from "./PrelimQuizSidebar";
import PrelimQuizSubmitBar from "./PrelimQuizSubmitBar";

const { Content, Sider } = Layout;
const { Text } = Typography;

function normalizeQuizType(raw?: string): QuizType {
  if ((raw || "").toUpperCase() === "SPACE") return "SPACE";
  return "AI";
}

function getStorageKey(contestId: string, quizType: QuizType) {
  return "prelim-quiz:" + contestId + ":" + quizType;
}

function getSubmitUrl(submissionId: number | string, autoSubmit = true) {
  return "/api/proxy/prelim-quizzes/submissions/" + submissionId + "/submit" +
    (autoSubmit ? "?auto_submit=true" : "");
}

function parseServerDate(value?: string) {
  if (!value) return null;

  const hasTimezone = /[zZ]|[+-]\d{2}:\d{2}$/.test(value);
  const normalized = hasTimezone ? value : value + "Z";
  const time = new Date(normalized).getTime();

  if (Number.isNaN(time)) return null;
  return time;
}

function isBlockedSubmissionStatus(status?: string | null) {
  return (
    status === "IN_PROGRESS" ||
    status === "SUBMITTED" ||
    status === "AUTO_SUBMITTED" ||
    status === "EXPIRED"
  );
}

function getBlockedSubmissionMessage(status?: string | null) {
  if (status === "IN_PROGRESS") {
    return "이미 시작된 예선 퀴즈는 재접속할 수 없습니다.";
  }

  return "이미 제출된 예선 퀴즈입니다.";
}

function isAlreadyStartedOrSubmittedReason(reason?: string | null) {
  return reason === "ALREADY_STARTED_OR_SUBMITTED" || reason === "ALREADY_SUBMITTED";
}

function PrelimQuizSecurityLayer({ enabled }: { enabled: boolean }) {
  const [shieldReason, setShieldReason] = useState<string | null>(null);
  const captureTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const clearCaptureTimer = () => {
      if (captureTimerRef.current) {
        window.clearTimeout(captureTimerRef.current);
        captureTimerRef.current = null;
      }
    };

    const showCaptureShield = () => {
      clearCaptureTimer();
      setShieldReason("capture");
      captureTimerRef.current = window.setTimeout(() => {
        setShieldReason((current) => (current === "capture" ? null : current));
        captureTimerRef.current = null;
      }, 3000);
    };

    const blockEvent = (event: Event) => {
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isBlockedShortcut =
        (event.ctrlKey || event.metaKey) && ["c", "x", "s", "p", "u"].includes(key);
      const isCaptureShortcut =
        event.key === "PrintScreen" ||
        (event.metaKey && event.shiftKey && ["3", "4", "5"].includes(event.key));

      if (isBlockedShortcut) {
        event.preventDefault();
      }

      if (isCaptureShortcut) {
        event.preventDefault();
        showCaptureShield();
      }
    };

    const handleBlur = () => {
      setShieldReason("inactive");
    };

    const handleFocus = () => {
      setShieldReason((current) => (current === "inactive" ? null : current));
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setShieldReason("inactive");
      }
    };

    const blockedEvents = ["copy", "cut", "contextmenu", "dragstart", "selectstart"] as const;
    blockedEvents.forEach((eventName) => {
      document.addEventListener(eventName, blockEvent);
    });
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearCaptureTimer();
      blockedEvents.forEach((eventName) => {
        document.removeEventListener(eventName, blockEvent);
      });
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, [enabled]);

  if (!enabled || !shieldReason) return null;

  return (
    <div
      aria-live="polite"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "#020617",
        color: "#fff",
        textAlign: "center",
        pointerEvents: "auto",
      }}
    >
      <Space orientation="vertical" size={8}>
        <Text style={{ color: "#fff", fontSize: 22, fontWeight: 700 }}>
          화면 보호 중
        </Text>
        <Text style={{ color: "rgba(255, 255, 255, 0.82)" }}>
          퀴즈 화면을 다시 활성화하면 계속 진행됩니다.
        </Text>
      </Space>
    </div>
  );
}

export default function PrelimQuizFullScreen() {
  const params = useParams<{ id: string; quizType: string }>();
  const router = useRouter();

  const contestId = params.id;
  const numericContestId = Number(contestId);
  const quizType = normalizeQuizType(params.quizType);
  const { data: contest } = useContest(numericContestId);
  const phases = useContestPhases(contest);
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";

  const [startData, setStartData] =
    useState<StudentPrelimQuizStartResponse | null>(null);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [savingQuestionId, setSavingQuestionId] = useState<number | null>(null);
  const [activeQuestionId, setActiveQuestionId] = useState<number | null>(null);

  const saveMutation = useSavePrelimAnswer();
  const submitMutation = useSubmitPrelimQuiz();
  const startMutation = useStartPrelimQuiz();

  const startedRef = useRef(false);
  const submittedRef = useRef(false);

  // 퀴즈 시작 / 세션 복원
  useEffect(() => {
    const key = getStorageKey(contestId, quizType);
    if (startData) return;
    if (startedRef.current) return;

    startedRef.current = true;

    const restoreStoredSession = async () => {
      const raw = sessionStorage.getItem(key);
      if (!raw) return false;

      try {
        const parsed = normalizePrelimQuizStartResponse(
          JSON.parse(raw) as StudentPrelimQuizStartResponse
        );
        const expiresTime = parseServerDate(parsed?.expires_at);

        if (!parsed?.submission_id || !expiresTime || expiresTime <= Date.now()) {
          sessionStorage.removeItem(key);
          return false;
        }

        try {
          const submission = await getPrelimQuizSubmission(parsed.submission_id);

          if (isBlockedSubmissionStatus(submission.status)) {
            sessionStorage.removeItem(key);
            message.info(getBlockedSubmissionMessage(submission.status));
            router.replace(`/contests/${contestId}/prelim?tab=quiz`);
            return true;
          }

          const restoredAnswers = submission.answers.reduce<Record<number, number[]>>(
            (acc, answer) => {
              acc[answer.question_id] = answer.choice_ids;
              return acc;
            },
            {}
          );
          setAnswers(restoredAnswers);
        } catch (error) {
          console.warn("[submission restore check failed]", error);
        }

        setStartData(parsed);
        return true;
      } catch {
        sessionStorage.removeItem(key);
        return false;
      }
    };

    (async () => {
      if (!isAdmin) {
        try {
          const access = await getPrelimQuizAccess(contestId, quizType);

          if (!access.can_access) {
            sessionStorage.removeItem(key);
            if (isAlreadyStartedOrSubmittedReason(access.reason)) {
              message.info("이미 시작했거나 제출한 예선 퀴즈입니다.");
            } else {
              message.warning(access.reason ?? "예선 퀴즈에 접근할 수 없습니다.");
            }
            router.replace("/contests/" + contestId + "/prelim?tab=quiz");
            return;
          }
        } catch (error) {
          message.warning(getApiErrorMessage(error, "예선 퀴즈에 접근할 수 없습니다."));
          router.replace("/contests/" + contestId + "/prelim?tab=quiz");
          return;
        }
      }

      const restored = await restoreStoredSession();
      if (restored) return;
      try {
        const res = await startMutation.mutateAsync({
          contestId,
          quizType,
        });

        setStartData(res);
        sessionStorage.setItem(key, JSON.stringify(res));
      } catch (error) {
        console.error("[start failed]", error);

        if (isAlreadyStartedOrSubmittedReason(getApiErrorCode(error))) {
          sessionStorage.removeItem(key);
          message.info("이미 시작했거나 제출한 예선 퀴즈입니다.");
        } else {
          showApiError(message, error, "퀴즈를 시작할 수 없습니다.");
        }

        router.replace("/contests/" + contestId + "/prelim?tab=quiz");
      }
    })();
  }, [contestId, isAdmin, quizType, router, startData, startMutation]);

  const { secondsLeft, isReady, isExpired } = usePrelimQuizTimer(
    startData?.expires_at
  );

  // 시간 만료 자동 제출
  useEffect(() => {
    if (!isReady) return;
    if (!isExpired) return;
    if (!startData?.submission_id) return;
    if (submittedRef.current) return;
    if (submitMutation.isPending) return;

    submittedRef.current = true;

    (async () => {
      try {
        await submitMutation.mutateAsync({
          submissionId: startData.submission_id,
          autoSubmit: true,
        });

        message.warning("시간이 종료되어 자동 제출되었습니다.");
      } catch (error) {
        console.error("[auto submit failed]", error);
        showApiError(message, error, "자동 제출 중 오류가 발생했습니다.");
      } finally {
        sessionStorage.removeItem(getStorageKey(contestId, quizType));
        router.replace(`/contests/${contestId}/prelim?tab=quiz`);
      }
    })();
  }, [
    isReady,
    isExpired,
    startData?.submission_id,
    submitMutation,
    router,
    contestId,
    quizType,
  ]);

  // 새로고침 / 페이지 이탈 시 자동 제출 처리
  useEffect(() => {
    const submissionId = startData?.submission_id;
    if (!submissionId) return;
    if (isAdmin) return;

    const key = getStorageKey(contestId, quizType);

    const submitOnExit = () => {
      if (submittedRef.current) return;

      sessionStorage.removeItem(key);

      void fetch(getSubmitUrl(submissionId, true), {
        method: "POST",
        credentials: "include",
        keepalive: true,
        cache: "no-store",
      }).catch(() => undefined);
    };

    const handleBeforeUnload = () => {
      submitOnExit();
    };

    const handlePageHide = () => {
      submitOnExit();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        submitOnExit();
      }
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (submittedRef.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;

      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      if (!anchor.href || anchor.href === window.location.href) return;

      event.preventDefault();
      submitOnExit();
      window.location.href = anchor.href;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      submitOnExit();
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [contestId, isAdmin, quizType, startData?.submission_id]);

  const questions = useMemo(() => startData?.questions ?? [], [startData?.questions]);
  const activeQuestionIndex = questions.findIndex(
    (question) => question.id === activeQuestionId
  );
  const normalizedActiveQuestionIndex =
    activeQuestionIndex >= 0 ? activeQuestionIndex : 0;
  const activeQuestion = questions[normalizedActiveQuestionIndex];

  useEffect(() => {
    if (questions.length === 0) {
      setActiveQuestionId(null);
      return;
    }

    if (!questions.some((question) => question.id === activeQuestionId)) {
      setActiveQuestionId(questions[0].id);
    }
  }, [activeQuestionId, questions]);

  const answeredCount = useMemo(() => {
    return Object.values(answers).filter((choiceIds) => choiceIds.length > 0).length;
  }, [answers]);

  const handleSelect = async (questionId: number, choiceIds: number[]) => {
    if (!startData?.submission_id) return;
    if (!isAdmin && !phases.canSubmitPrelimQuiz) {
      message.warning("예선 제출 기간이 종료되었습니다.");
      return;
    }
    if (submittedRef.current) return;
    if (isExpired) return;

    setAnswers((prev) => ({
      ...prev,
      [questionId]: choiceIds,
    }));

    setSavingQuestionId(questionId);

    try {
      await saveMutation.mutateAsync({
        submissionId: startData.submission_id,
        questionId,
        choiceIds,
      });
    } catch (error) {
      showApiError(message, error, "답안 저장에 실패했습니다.");
    } finally {
      setSavingQuestionId(null);
    }
  };

  const handleManualSubmit = async () => {
    if (!startData?.submission_id) return;
    if (!isAdmin && !phases.canSubmitPrelimQuiz) {
      message.warning("예선 제출 기간이 종료되었습니다.");
      return;
    }
    if (submittedRef.current) return;

    Modal.confirm({
      title: "제출하시겠습니까?",
      content: "제출 후에는 다시 수정할 수 없습니다.",
      okText: "제출",
      cancelText: "취소",
      onOk: async () => {
        try {
          submittedRef.current = true;

          await submitMutation.mutateAsync({
            submissionId: startData.submission_id,
            autoSubmit: false,
          });

          sessionStorage.removeItem(getStorageKey(contestId, quizType));

          Modal.success({
            title: "제출 완료",
            content: "예선 퀴즈 제출이 완료되었습니다.",
            onOk: () =>
              router.replace(`/contests/${contestId}/prelim?tab=quiz`),
          });
        } catch (error) {
          console.error("[manual submit failed]", error);
          submittedRef.current = false;
          showApiError(message, error, "제출에 실패했습니다.");
        }
      },
    });
  };

  const handleGoQuestion = (questionId: number) => {
    setActiveQuestionId(questionId);
  };

  const securityEnabled = !isAdmin;

  if (!startData) {
    return (
      <Card>
        <Spin />
        <Text style={{ marginLeft: 12 }}>퀴즈를 준비하는 중입니다...</Text>
      </Card>
    );
  }

  return (
    <>
      <PrelimQuizSecurityLayer enabled={securityEnabled} />
      <Layout
        style={{
          background: "transparent",
          minHeight: "70vh",
          userSelect: securityEnabled ? "none" : undefined,
          WebkitUserSelect: securityEnabled ? "none" : undefined,
        }}
      >
      <Content>
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
          <PrelimQuizHeader
            title={startData.title}
            description={startData.description}
            quizType={quizType}
            secondsLeft={secondsLeft ?? 0}
            durationSeconds={startData.duration_seconds}
          />

          <Row gutter={16} align="top">
            <Col xs={24} lg={18}>
              <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                {activeQuestion ? (
                  <>
                    <PrelimQuizQuestionCard
                      question={activeQuestion}
                      selectedChoiceIds={answers[activeQuestion.id]}
                      saving={savingQuestionId === activeQuestion.id}
                      onSelect={handleSelect}
                    />

                    <Row justify="space-between" align="middle" gutter={[12, 12]}>
                      <Col>
                        <Button
                          disabled={normalizedActiveQuestionIndex === 0}
                          onClick={() =>
                            handleGoQuestion(
                              questions[normalizedActiveQuestionIndex - 1].id
                            )
                          }
                        >
                          이전 문제
                        </Button>
                      </Col>

                      <Col>
                        <Text type="secondary">
                          {normalizedActiveQuestionIndex + 1} / {questions.length}
                        </Text>
                      </Col>

                      <Col>
                        <Button
                          type="primary"
                          disabled={
                            normalizedActiveQuestionIndex === questions.length - 1
                          }
                          onClick={() =>
                            handleGoQuestion(
                              questions[normalizedActiveQuestionIndex + 1].id
                            )
                          }
                        >
                          다음 문제
                        </Button>
                      </Col>
                    </Row>
                  </>
                ) : (
                  <Card>표시할 문제가 없습니다.</Card>
                )}
              </Space>
            </Col>

            <Col xs={24} lg={6}>
              <Sider
                width="100%"
                theme="light"
                style={{ background: "transparent" }}
              >
                <PrelimQuizSidebar
                  questions={questions}
                  answers={answers}
                  activeQuestionId={activeQuestion?.id}
                  onGoQuestion={handleGoQuestion}
                />
              </Sider>
            </Col>
          </Row>

          <PrelimQuizSubmitBar
            answeredCount={answeredCount}
            totalCount={questions.length}
            submitting={submitMutation.isPending}
            disabled={!isAdmin && !phases.canSubmitPrelimQuiz}
            onSubmit={handleManualSubmit}
          />
        </Space>
      </Content>
      </Layout>
    </>
  );
}
