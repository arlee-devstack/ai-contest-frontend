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

export function getContestPhases(contest: ContestDetail | undefined, now = Date.now()) {
  if (!contest) {
    return {
      hasPreliminary: false,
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

  const hasPreliminary = contest?.hasPreliminary === true;
  const registrationEnded = isAfter(contest?.registrationDeadlineAt, now);
  const prelimStarted = hasPreliminary && isAtOrAfter(contest?.preliminaryStartAt, now);
  const prelimEnded = hasPreliminary && isAfter(contest?.preliminaryEndAt, now);
  const prelimResultPublished =
    hasPreliminary && isAtOrAfter(contest?.preliminaryResultAt, now);
  const finalStarted = isAtOrAfter(contest?.finalStartAt, now);
  const finalEnded = isAfter(contest?.finalEndAt, now);
  const finalResultPublished = isAtOrAfter(contest?.finalResultAt, now);

  return {
    hasPreliminary,
    registrationEnded,
    canApply: !registrationEnded,
    prelimStarted,
    prelimEnded,
    prelimActive:
      hasPreliminary &&
      !isBefore(contest?.preliminaryStartAt, now) &&
      !isAfter(contest?.preliminaryEndAt, now),
    prelimResultPublished,
    finalStarted,
    finalEnded,
    finalActive: !isBefore(contest?.finalStartAt, now) && !isAfter(contest?.finalEndAt, now),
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
