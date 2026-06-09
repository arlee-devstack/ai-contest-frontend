import type { ContestDetail } from "@/lib/api/contests.client";

export const PERIOD_UNAVAILABLE_MESSAGE = "현재 접근 가능한 기간이 아닙니다.";

function toTime(value?: string) {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

function isBefore(value: string | undefined, now: number) {
  const time = toTime(value);
  return time !== null && now < time;
}

function isAfter(value: string | undefined, now: number) {
  const time = toTime(value);
  return time !== null && now > time;
}

function isAtOrAfter(value: string | undefined, now: number) {
  const time = toTime(value);
  return time === null || now >= time;
}

function closedPhases(hasPreliminary = false) {
  return {
    hasPreliminary,
    registrationEnded: false,
    canApply: false,
    prelimStarted: false,
    prelimEnded: false,
    prelimActive: false,
    prelimResultPublished: false,
    finalStarted: false,
    finalEnded: false,
    finalActive: false,
    finalResultPublished: false,
    canAccessPrelimPage: false,
    canSubmitPrelimQuiz: false,
    canAccessLeaderboardPage: false,
    canAccessFinalPage: false,
    canUseFinalWorkspace: false,
    canViewFinalPublicLeaderboard: false,
    canViewFinalPrivateLeaderboard: false,
  };
}

export function getContestPhases(contest: ContestDetail | undefined, now?: number | null) {
  if (!contest || !Number.isFinite(now)) {
    return closedPhases(contest?.hasPreliminary === true);
  }

  const currentNow = now as number;
  const hasPreliminary = contest?.hasPreliminary === true;
  const registrationEnded = isAfter(contest?.registrationDeadlineAt, currentNow);
  const prelimStarted = hasPreliminary && isAtOrAfter(contest?.preliminaryStartAt, currentNow);
  const prelimEnded = hasPreliminary && isAfter(contest?.preliminaryEndAt, currentNow);
  const prelimResultPublished =
    hasPreliminary && isAtOrAfter(contest?.preliminaryResultAt, currentNow);
  const finalStarted = isAtOrAfter(contest?.finalStartAt, currentNow);
  const finalEnded = isAfter(contest?.finalEndAt, currentNow);
  const finalResultPublished = isAtOrAfter(contest?.finalResultAt, currentNow);

  return {
    hasPreliminary,
    registrationEnded,
    canApply: !registrationEnded,
    prelimStarted,
    prelimEnded,
    prelimActive:
      hasPreliminary &&
      !isBefore(contest?.preliminaryStartAt, currentNow) &&
      !isAfter(contest?.preliminaryEndAt, currentNow),
    prelimResultPublished,
    finalStarted,
    finalEnded,
    finalActive: !isBefore(contest?.finalStartAt, currentNow) && !isAfter(contest?.finalEndAt, currentNow),
    finalResultPublished,
    canAccessPrelimPage: !hasPreliminary || prelimStarted,
    canSubmitPrelimQuiz: hasPreliminary && prelimStarted && !prelimEnded,
    canAccessLeaderboardPage: hasPreliminary ? prelimResultPublished : finalStarted,
    canAccessFinalPage: finalStarted,
    canUseFinalWorkspace: finalStarted && !finalEnded,
    canViewFinalPublicLeaderboard: finalStarted,
    canViewFinalPrivateLeaderboard: finalResultPublished,
  };
}
