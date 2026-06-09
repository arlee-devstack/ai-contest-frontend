"use client";

import { useEffect, useMemo, useState } from "react";
import type { ContestDetail } from "@/lib/api/contests.client";
import { getContestPhases } from "@/lib/contestPhases";
import { useServerNow } from "@/lib/hooks/useServerNow";

const MAX_TIMEOUT_MS = 2_147_483_647;

function toTime(value?: string) {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

function getNextPhaseTime(contest: ContestDetail | undefined, now: number) {
  if (!contest) return null;

  const times = [
    contest.registrationDeadlineAt,
    contest.preliminaryStartAt,
    contest.preliminaryEndAt,
    contest.preliminaryResultAt,
    contest.finalStartAt,
    contest.finalEndAt,
    contest.finalResultAt,
  ]
    .map(toTime)
    .filter((time): time is number => time !== null && time > now)
    .sort((a, b) => a - b);

  return times[0] ?? null;
}

export function useContestPhases(contest: ContestDetail | undefined) {
  const serverNow = useServerNow();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(serverNow.now);
  }, [serverNow.now]);

  useEffect(() => {
    if (now === null) return;

    const nextTime = getNextPhaseTime(contest, now);
    if (nextTime === null) return;

    const delay = Math.min(Math.max(nextTime - now + 25, 0), MAX_TIMEOUT_MS);
    const id = window.setTimeout(() => {
      setNow(nextTime + 25);
    }, delay);

    return () => window.clearTimeout(id);
  }, [contest, now, serverNow.now]);

  return useMemo(() => getContestPhases(contest, now), [contest, now]);
}
