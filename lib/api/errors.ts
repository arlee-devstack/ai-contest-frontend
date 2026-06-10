import type { MessageInstance } from "antd/es/message/interface";
import { ApiError } from "@/lib/api/apiFetch.client";

const PERIOD_ERROR_CODES = new Set([
  "APPLICATION_CLOSED",
  "REGISTRATION_CLOSED",
  "PRELIM_NOT_STARTED",
  "PRELIM_SUBMISSION_CLOSED",
  "PRELIM_LEADERBOARD_NOT_OPEN",
  "FINAL_NOT_STARTED",
  "FINAL_SUBMISSION_CLOSED",
  "FINAL_WORKSPACE_CLOSED",
  "FINAL_LEADERBOARD_NOT_OPEN",
  "FINAL_PRIVATE_LEADERBOARD_NOT_OPEN",
]);

function getPayloadValue(payload: unknown, key: "detail" | "message" | "code") {
  if (typeof payload !== "object" || payload === null) return undefined;

  const value = (payload as Record<string, unknown>)[key];
  if (typeof value === "string") return value;

  const detail = (payload as Record<string, unknown>).detail;
  if (typeof detail !== "object" || detail === null) return undefined;

  const nestedValue = (detail as Record<string, unknown>)[key];
  return typeof nestedValue === "string" ? nestedValue : undefined;
}

export function getApiErrorCode(error: unknown) {
  if (error instanceof ApiError) {
    return error.code ?? getPayloadValue(error.payload, "code");
  }
  return undefined;
}

export function getApiErrorMessage(error: unknown, fallback = "요청 처리 중 오류가 발생했습니다.") {
  if (error instanceof ApiError) {
    return (
      getPayloadValue(error.payload, "message") ??
      getPayloadValue(error.payload, "detail") ??
      error.detail ??
      error.message
    );
  }

  return error instanceof Error ? error.message : fallback;
}

export function isPeriodError(error: unknown) {
  if (!(error instanceof ApiError)) return false;

  const code = getApiErrorCode(error);
  if (code && PERIOD_ERROR_CODES.has(code)) return true;
  if (code && /(?:CLOSED|NOT_STARTED|NOT_OPEN|PERIOD)/.test(code)) return true;

  const message = getApiErrorMessage(error, "");
  return (
    error.status === 403 &&
    /기간|마감|시작 전|공개 기간|종료/.test(message)
  );
}

export function showApiError(
  messageApi: MessageInstance,
  error: unknown,
  fallback?: string
) {
  const content = getApiErrorMessage(error, fallback);
  if (isPeriodError(error)) {
    messageApi.warning(content);
    return;
  }

  messageApi.error(content);
}
