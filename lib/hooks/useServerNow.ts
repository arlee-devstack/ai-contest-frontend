"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getServerTime } from "@/lib/api/serverTime.client";

type ServerClockState = {
  baseServerTime: number;
  basePerformanceTime: number;
};

function getMonotonicTime() {
  if (typeof performance === "undefined") return 0;
  return performance.now();
}

export function useServerNow() {
  const [clock, setClock] = useState<ServerClockState | null>(null);
  const sync = useCallback(async () => {
    const response = await getServerTime();
    const serverTime = new Date(response.now).getTime();

    if (!Number.isFinite(serverTime)) return;

    setClock({
      baseServerTime: serverTime,
      basePerformanceTime: getMonotonicTime(),
    });
  }, []);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void sync();
    }, 0);

    const id = window.setInterval(() => {
      void sync();
    }, 60_000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(id);
    };
  }, [sync]);

  const now = useMemo(() => {
    if (!clock) return null;
    return clock.baseServerTime + (getMonotonicTime() - clock.basePerformanceTime);
  }, [clock]);

  return {
    now,
    isReady: now !== null,
    refetch: sync,
  };
}
