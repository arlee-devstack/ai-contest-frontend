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
  Watermark,
} from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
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
  navigatePrelimQuizQuestion,
} from "@/lib/api/prelimQuiz.client";
import type {
  QuizType,
  StudentPrelimQuizStartResponse,
} from "./types";
import type { StudentPrelimSubmissionStatus } from "./types";
import { ApiError } from "@/lib/api/apiFetch.client";
import PrelimQuizHeader from "./PrelimQuizHeader";
import PrelimQuizQuestionCard from "./PrelimQuizQuestionCard";
import PrelimQuizSidebar from "./PrelimQuizSidebar";
import PrelimQuizSubmitBar from "./PrelimQuizSubmitBar";
import {
  getPrelimSubmissionStorageKey,
  readPrelimSubmission,
  removePrelimSubmission,
  writePrelimSubmission,
} from "./submissionStorage";

const { Content, Sider } = Layout;
const { Text } = Typography;

function normalizeQuizType(raw?: string): QuizType {
  if ((raw || "").toUpperCase() === "SPACE") return "SPACE";
  return "AI";
}

function getSubmitUrl(submissionId: number | string) {
  return (
    "/api/proxy/prelim-quizzes/submissions/" +
    submissionId +
    "/submit?auto_submit=true"
  );
}

function isAlreadyStartedOrSubmittedReason(reason?: string | null) {
  return reason === "ALREADY_STARTED_OR_SUBMITTED" || reason === "ALREADY_SUBMITTED";
}

function maskEmail(email?: string) {
  if (!email) return "참가자";
  const [local, domain] = email.split("@");
  if (!domain) return `${email.slice(0, 2)}***`;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

function formatWatermarkTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
  ].join(" ");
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
      flushSync(() => {
        setShieldReason("capture");
      });
      captureTimerRef.current = window.setTimeout(() => {
        setShieldReason((current) => (current === "capture" ? null : current));
        captureTimerRef.current = null;
      }, 3000);
    };

    const clearCapturedClipboard = () => {
      if (!navigator.clipboard?.writeText) return;
      void navigator.clipboard.writeText("").catch(() => undefined);
    };

    const blockEvent = (event: Event) => {
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isBlockedShortcut =
        (event.ctrlKey || event.metaKey) && ["c", "x", "s", "p", "u"].includes(key);
      const isCaptureShortcut =
        key === "printscreen" ||
        event.code === "PrintScreen" ||
        (event.metaKey &&
          event.shiftKey &&
          ["3", "4", "5", "s"].includes(key));

      if (isBlockedShortcut) {
        event.preventDefault();
      }

      if (isCaptureShortcut) {
        event.preventDefault();
        event.stopPropagation();
        showCaptureShield();
        clearCapturedClipboard();
        window.setTimeout(clearCapturedClipboard, 150);
        window.setTimeout(clearCapturedClipboard, 500);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== "printscreen" &&
        event.code !== "PrintScreen"
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      showCaptureShield();
      clearCapturedClipboard();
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
    document.addEventListener("keyup", handleKeyUp);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearCaptureTimer();
      blockedEvents.forEach((eventName) => {
        document.removeEventListener(eventName, blockEvent);
      });
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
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
  const queryClient = useQueryClient();

  const contestId = params.id;
  const numericContestId = Number(contestId);
  const quizType = normalizeQuizType(params.quizType);
  const { data: contest } = useContest(numericContestId);
  const phases = useContestPhases(contest);
  const { role, me, isLoading: authLoading } = useAuth();
  const isAdmin = role === "ADMIN";
  const userId = me?.user.id;
  const storageKey = userId
    ? getPrelimSubmissionStorageKey(contestId, quizType, userId)
    : null;

  const [startData, setStartData] =
    useState<StudentPrelimQuizStartResponse | null>(null);
  const [selectedChoiceIds, setSelectedChoiceIds] = useState<number[]>([]);
  const [terminalStatus, setTerminalStatus] =
    useState<StudentPrelimSubmissionStatus | null>(null);
  const [navigatingQuestion, setNavigatingQuestion] = useState(false);
  const [answerDirty, setAnswerDirty] = useState(false);
  const [watermarkTime, setWatermarkTime] = useState("");

  const saveMutation = useSavePrelimAnswer();
  const submitMutation = useSubmitPrelimQuiz();
  const startMutation = useStartPrelimQuiz();

  const startedRef = useRef(false);
  const submittedRef = useRef(false);
  const exitSubmissionStartedRef = useRef(false);
  const restoringHistoryRef = useRef(false);
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const updateTime = () => setWatermarkTime(formatWatermarkTime(new Date()));
    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // 퀴즈 시작 / 세션 복원
  useEffect(() => {
    if (authLoading || !userId || !storageKey) return;
    if (startData) return;
    if (startedRef.current) return;

    startedRef.current = true;

    const restoreStoredSession = async () => {
      const stored = readPrelimSubmission(contestId, quizType, userId);
      if (!stored) return false;

      try {
        const submission = await getPrelimQuizSubmission(stored.submissionId);
        if (submission.status === "IN_PROGRESS") {
          await submitMutation.mutateAsync({
            submissionId: stored.submissionId,
            autoSubmit: true,
          });
          removePrelimSubmission(contestId, quizType, userId);
          message.warning(
            "페이지 이탈로 인해 기존 응시가 자동 제출되었습니다."
          );
          router.replace(`/contests/${contestId}/prelim?tab=quiz`);
          return true;
        }

        removePrelimSubmission(contestId, quizType, userId);
        setTerminalStatus(
          submission.status as StudentPrelimSubmissionStatus
        );
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          removePrelimSubmission(contestId, quizType, userId);
          return false;
        }
        if (error instanceof ApiError && error.status === 409) {
          removePrelimSubmission(contestId, quizType, userId);
          router.replace(`/contests/${contestId}/prelim?tab=quiz`);
          return true;
        }
        message.error("기존 응시 상태를 확인하지 못했습니다.");
        return false;
      }
    };

    (async () => {
      const restored = await restoreStoredSession();
      if (restored) return;

      if (!isAdmin) {
        try {
          const access = await getPrelimQuizAccess(contestId, quizType);

          if (!access.can_access) {
            if (isAlreadyStartedOrSubmittedReason(access.reason)) {
              message.info("이미 응시한 예선 퀴즈입니다.");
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

      try {
        const res = await startMutation.mutateAsync({
          contestId,
          quizType,
        });

        setStartData(res);
        setSelectedChoiceIds(Array.from(new Set(res.selected_choice_ids)));
        writePrelimSubmission(contestId, quizType, userId, res.submission_id);
      } catch (error) {
        console.error("[start failed]", error);

        if (isAlreadyStartedOrSubmittedReason(getApiErrorCode(error))) {
          message.info("이미 응시한 예선 퀴즈입니다.");
        } else {
          showApiError(message, error, "퀴즈를 시작할 수 없습니다.");
        }

        router.replace("/contests/" + contestId + "/prelim?tab=quiz");
      }
    })();
  }, [
    authLoading,
    contestId,
    isAdmin,
    quizType,
    router,
    startData,
    startMutation,
    storageKey,
    submitMutation,
    userId,
  ]);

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

        if (userId) {
          removePrelimSubmission(contestId, quizType, userId);
        }
        message.warning("시간이 종료되어 자동 제출되었습니다.");
      } catch (error) {
        console.error("[auto submit failed]", error);
        showApiError(message, error, "자동 제출 중 오류가 발생했습니다.");
      } finally {
        setSelectedChoiceIds([]);
        setStartData((current) =>
          current ? { ...current, current_question: null } : current
        );
        setTerminalStatus("EXPIRED");
      }
    })();
  }, [
    isReady,
    isExpired,
    startData?.submission_id,
    submitMutation,
    contestId,
    quizType,
    userId,
  ]);

  // 새로고침, 닫기, 링크 이동, 뒤로가기 시 경고 후 자동 제출
  useEffect(() => {
    const submissionId = startData?.submission_id;
    if (!submissionId || terminalStatus) return;

    const submitOnExit = () => {
      if (submittedRef.current || exitSubmissionStartedRef.current) return;

      exitSubmissionStartedRef.current = true;
      submittedRef.current = true;

      void fetch(getSubmitUrl(submissionId), {
        method: "POST",
        credentials: "include",
        keepalive: true,
        cache: "no-store",
      }).catch(() => undefined);
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (submittedRef.current) return;

      event.preventDefault();
      event.returnValue = true;
    };

    const handlePageHide = () => {
      submitOnExit();
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (submittedRef.current || event.defaultPrevented || event.button !== 0) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;

      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }
      if (!anchor.href || anchor.href === window.location.href) return;

      const shouldLeave = window.confirm(
        "퀴즈 화면을 벗어나면 현재까지의 답안이 즉시 제출됩니다. 이동하시겠습니까?"
      );
      if (!shouldLeave) {
        event.preventDefault();
        return;
      }

      event.preventDefault();
      submitOnExit();
      window.location.href = anchor.href;
    };

    const handlePopState = () => {
      if (submittedRef.current) return;
      if (restoringHistoryRef.current) {
        restoringHistoryRef.current = false;
        return;
      }

      const shouldLeave = window.confirm(
        "뒤로가면 현재까지의 답안이 즉시 제출됩니다. 이동하시겠습니까?"
      );
      if (shouldLeave) {
        submitOnExit();
        return;
      }

      restoringHistoryRef.current = true;
      window.history.go(1);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [
    contestId,
    quizType,
    startData?.submission_id,
    storageKey,
    terminalStatus,
  ]);

  const syncSubmissionState = useCallback(async () => {
    if (!startData?.submission_id) return;

    const submission = await getPrelimQuizSubmission(startData.submission_id);
    if (submission.status !== "IN_PROGRESS") {
      if (userId) {
        removePrelimSubmission(contestId, quizType, userId);
      }
      setSelectedChoiceIds([]);
      setStartData((current) =>
        current ? { ...current, current_question: null } : current
      );
      setTerminalStatus(submission.status as StudentPrelimSubmissionStatus);
      return;
    }

    setStartData((current) =>
      current
        ? {
            ...current,
            started_at: submission.started_at,
            expires_at: submission.expires_at,
            total_questions: submission.total_questions,
            answered_count: submission.answered_count,
            active_question_index: submission.active_question_index,
            current_question: submission.current_question,
            selected_choice_ids: submission.selected_choice_ids,
            question_progress: submission.question_progress,
          }
        : current
    );
    setSelectedChoiceIds(
      Array.from(new Set(submission.selected_choice_ids))
    );
    setAnswerDirty(false);
  }, [contestId, quizType, startData?.submission_id, userId]);

  const handleGoQuestion = async (questionIndex: number) => {
    if (
      !startData?.submission_id ||
      navigatingQuestion ||
      saveMutation.isPending ||
      answerDirty
    ) {
      return;
    }
    const target = startData.question_progress.find(
      (question) => question.index === questionIndex
    );
    if (!target) return;
    if (questionIndex === startData.active_question_index) return;

    setNavigatingQuestion(true);
    try {
      const response = await navigatePrelimQuizQuestion(
        startData.submission_id,
        questionIndex
      );
      setStartData((current) =>
        current
          ? {
              ...current,
              total_questions: response.total_questions,
              answered_count: response.answered_count,
              active_question_index: response.active_question_index,
              current_question: response.current_question,
              selected_choice_ids: response.selected_choice_ids,
              question_progress: response.question_progress,
            }
          : current
      );
      setSelectedChoiceIds(
        Array.from(new Set(response.selected_choice_ids))
      );
      setAnswerDirty(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        await syncSubmissionState().catch(() => undefined);
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        if (userId) {
          removePrelimSubmission(contestId, quizType, userId);
        }
        router.replace(`/contests/${contestId}/prelim?tab=quiz`);
        return;
      }
      showApiError(message, error, "문항을 불러오지 못했습니다.");
    } finally {
      setNavigatingQuestion(false);
    }
  };

  const handleSelect = (_questionId: number, choiceIds: number[]) => {
    if (saveMutation.isPending || terminalStatus) return;
    const normalizedChoiceIds = Array.from(new Set(choiceIds));
    setSelectedChoiceIds(normalizedChoiceIds);
    setAnswerDirty(true);

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      void handleConfirmAnswer(normalizedChoiceIds);
    }, 100);
  };

  const handleConfirmAnswer = async (choiceIds = selectedChoiceIds) => {
    if (!startData?.submission_id) return;
    const currentQuestion = startData.current_question;
    if (!currentQuestion) return;
    if (!isAdmin && !phases.canSubmitPrelimQuiz) {
      message.warning("예선 제출 기간이 종료되었습니다.");
      return;
    }
    if (submittedRef.current) return;
    if (isExpired) return;
    if (saveMutation.isPending) return;
    if (choiceIds.length === 0) {
      message.warning("선지를 하나 이상 선택해 주세요.");
      return;
    }

    setAnswerDirty(false);
    try {
      const response = await saveMutation.mutateAsync({
        submissionId: startData.submission_id,
        questionId: currentQuestion.id,
        choiceIds: Array.from(new Set(choiceIds)),
      });
      setStartData((current) =>
        current
          ? {
              ...current,
              answered_count: response.answered_count,
              total_questions: response.total_questions,
              active_question_index: response.active_question_index,
              current_question: response.current_question,
              selected_choice_ids: response.selected_choice_ids,
              question_progress: response.question_progress,
            }
          : current
      );
      setSelectedChoiceIds(
        Array.from(new Set(response.selected_choice_ids))
      );
      setAnswerDirty(false);
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, "");

      if (
        error instanceof ApiError &&
        error.status === 409 &&
        /Submission already closed/i.test(errorMessage)
      ) {
        await syncSubmissionState().catch(() => undefined);
        return;
      }

      if (
        error instanceof ApiError &&
        error.status === 409 &&
        /Quiz time expired/i.test(errorMessage)
      ) {
        if (userId) {
          removePrelimSubmission(contestId, quizType, userId);
        }
        setSelectedChoiceIds([]);
        setStartData((current) =>
          current ? { ...current, current_question: null } : current
        );
        setTerminalStatus("EXPIRED");
        return;
      }

      if (
        error instanceof ApiError &&
        error.status === 422 &&
        /Invalid choice for question/i.test(errorMessage)
      ) {
        message.warning("선지 상태가 변경되어 서버 상태로 다시 동기화합니다.");
        await syncSubmissionState().catch(() => undefined);
        return;
      }

      if (
        error instanceof ApiError &&
        error.status === 422 &&
        /choice_ids must be unique/i.test(errorMessage)
      ) {
        setSelectedChoiceIds((current) => Array.from(new Set(current)));
      }

      if (error instanceof ApiError && error.status === 404) {
        if (userId) {
          removePrelimSubmission(contestId, quizType, userId);
        }
        message.error("응시 정보를 찾을 수 없습니다.");
        router.replace(`/contests/${contestId}/prelim?tab=quiz`);
        return;
      }

      setAnswerDirty(true);
      showApiError(message, error, "답안 확정에 실패했습니다.");
    }
  };

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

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

          if (userId) {
            removePrelimSubmission(contestId, quizType, userId);
          }
          await queryClient.invalidateQueries({
            queryKey: ["prelim-quiz-access", contestId, quizType],
          });
          setSelectedChoiceIds([]);
          setStartData((current) =>
            current ? { ...current, current_question: null } : current
          );
          setTerminalStatus("SUBMITTED");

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

  const securityEnabled =
    Boolean(startData?.submission_id) &&
    terminalStatus === null &&
    !submittedRef.current;

  if (terminalStatus) {
    const expired = terminalStatus === "EXPIRED";
    const autoSubmitted = terminalStatus === "AUTO_SUBMITTED";
    return (
      <Card>
        <Space orientation="vertical" size={12}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {expired
              ? "응시 시간이 종료되었습니다."
              : autoSubmitted
                ? "자동 제출이 완료되었습니다."
                : "제출이 완료되었습니다."}
          </Typography.Title>
          <Text type="secondary">
            {expired
              ? "제한 시간이 만료되어 더 이상 답안을 입력할 수 없습니다."
              : autoSubmitted
                ? "페이지 이탈로 인해 기존 응시가 자동 제출되었습니다."
              : "제출된 예선 퀴즈는 다시 수정할 수 없습니다."}
          </Text>
          <Button
            type="primary"
            onClick={() =>
              router.replace(`/contests/${contestId}/prelim?tab=quiz`)
            }
          >
            예선 화면으로 돌아가기
          </Button>
        </Space>
      </Card>
    );
  }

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
      <Watermark
        content={[
          maskEmail(me?.user.email),
          `응시 ID ${startData.submission_id}`,
          watermarkTime,
        ]}
        gap={[120, 100]}
        rotate={-18}
        font={{ color: "rgba(15, 23, 42, 0.14)", fontSize: 14 }}
        zIndex={10}
      >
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

          <Spin
            spinning={
              answerDirty || saveMutation.isPending || navigatingQuestion
            }
            tip={
              navigatingQuestion
                ? "문항을 불러오는 중..."
                : "답안을 저장하는 중..."
            }
          >
          <Row gutter={[16, 16]} align="top">
            <Col xs={24} lg={18}>
              {startData.current_question ? (
                <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                  <Card size="small">
                    <Text type="secondary">
                      현재 문항 {startData.active_question_index + 1} /{" "}
                      {startData.total_questions}
                    </Text>
                  </Card>

                  <PrelimQuizQuestionCard
                    question={startData.current_question}
                    selectedChoiceIds={selectedChoiceIds}
                    onSelect={handleSelect}
                  />

                  <Row justify="space-between" gutter={[12, 12]}>
                    <Col>
                      <Button
                        disabled={
                          startData.active_question_index <= 0
                        }
                        onClick={() =>
                          void handleGoQuestion(
                            startData.active_question_index - 1
                          )
                        }
                      >
                        이전 문제
                      </Button>
                    </Col>
                    <Col>
                      <Button
                        disabled={
                          startData.active_question_index >=
                            startData.total_questions - 1
                        }
                        onClick={() =>
                          void handleGoQuestion(
                            startData.active_question_index + 1
                          )
                        }
                      >
                        다음 문제
                      </Button>
                    </Col>
                  </Row>

                  <Text type="secondary" style={{ textAlign: "right" }}>
                    {saveMutation.isPending
                      ? "답안을 자동 저장하는 중..."
                      : answerDirty
                        ? "변경 사항을 자동 저장합니다..."
                        : selectedChoiceIds.length > 0
                          ? "답안이 저장되었습니다."
                          : "선지를 선택하면 자동 저장됩니다."}
                  </Text>
                </Space>
              ) : (
                <Card>
                  <Text type="secondary">
                    표시할 수 있는 문항이 없습니다.
                  </Text>
                </Card>
              )}
            </Col>

            <Col xs={24} lg={6}>
              <Sider
                width="100%"
                theme="light"
                style={{ background: "transparent" }}
              >
                <PrelimQuizSidebar
                  progress={startData.question_progress}
                  activeQuestionIndex={startData.active_question_index}
                  onGoQuestion={(index) => void handleGoQuestion(index)}
                />
              </Sider>
            </Col>
          </Row>

          <PrelimQuizSubmitBar
            answeredCount={startData.answered_count}
            totalCount={startData.total_questions}
            submitting={submitMutation.isPending}
            disabled={
              !isAdmin && !phases.canSubmitPrelimQuiz
            }
            onSubmit={handleManualSubmit}
          />
          </Spin>
        </Space>
      </Content>
      </Layout>
      </Watermark>
    </>
  );
}
