"use client";

import { useEffect, useState } from "react";
import type { Role } from "@/types/auth";
import { getMe } from "@/lib/api/auth.client";

export function useAuth() {
  const [role, setRole] = useState<Role>("GUEST");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await getMe();
        if (alive) setRole(me.role ?? "GUEST");
      } catch {
        if (alive) setRole("GUEST");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return { role, isLoggedIn: role !== "GUEST", loading };
}