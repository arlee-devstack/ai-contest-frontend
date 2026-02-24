import { useMemo } from "react";
import type { Role } from "@/types/auth";

export function useAuth() {
  // TODO: 나중에 JWT/세션에서 role 읽기
  const role = useMemo<Role>(() => "GUEST", []);
  const isLoggedIn = role !== "GUEST";
  return { role, isLoggedIn };
}