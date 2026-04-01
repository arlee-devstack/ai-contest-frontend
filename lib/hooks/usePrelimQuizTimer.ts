"use client";

import { useEffect, useMemo, useState } from "react";

export function usePrelimQuizTimer(expiresAt?: string) {
  const initial = useMemo(() => {
    if (!expiresAt) return 0;
    return Math.max(
      0,
      Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
    );
  }, [expiresAt]);

  const [secondsLeft, setSecondsLeft] = useState(initial);

  useEffect(() => {
    if (!expiresAt) return;

    const tick = () => {
      const diff = Math.floor(
        (new Date(expiresAt).getTime() - Date.now()) / 1000
      );
      setSecondsLeft(Math.max(0, diff));
    };

    tick();
    const timer = window.setInterval(tick, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt]);

  return {
    secondsLeft,
    isExpired: secondsLeft <= 0,
  };
}