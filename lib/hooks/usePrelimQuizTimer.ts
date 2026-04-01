"use client";

import { useEffect, useState } from "react";

function parseServerDate(value?: string) {
  if (!value) return null;

  const hasTimezone = /[zZ]|[+\-]\d{2}:\d{2}$/.test(value);
  const normalized = hasTimezone ? value : `${value}Z`;

  const time = new Date(normalized).getTime();
  if (Number.isNaN(time)) return null;

  return time;
}

function getSecondsLeft(expiresAt?: string) {
  const expiresTime = parseServerDate(expiresAt);
  if (!expiresTime) return null;

  return Math.max(0, Math.floor((expiresTime - Date.now()) / 1000));
}

export function usePrelimQuizTimer(expiresAt?: string) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) {
      setSecondsLeft(null);
      return;
    }

    const tick = () => {
      setSecondsLeft(getSecondsLeft(expiresAt));
    };

    tick();
    const timer = window.setInterval(tick, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt]);

  return {
    secondsLeft,
    isReady: secondsLeft !== null,
    isExpired: secondsLeft !== null && secondsLeft <= 0,
  };
}