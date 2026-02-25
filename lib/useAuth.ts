"use client";

import { useMe } from "@/lib/queries/useMe";
import type { Role } from "@/types/auth";

export function useAuth() {
  const { data, isLoading, isError } = useMe();

  const role: Role = data?.role ?? "GUEST";
  const isLoggedIn = !isError && role !== "GUEST";

  return { role, isLoggedIn, me: data, isLoading };
}