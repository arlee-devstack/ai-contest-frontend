"use client";
import { apiFetchClient } from "./apiFetch.client";
import type { Role } from "@/types/auth";

export type MeResponse = {
  id: string;
  email: string;
  name?: string;
  role: Role; // "ADMIN" | ...
};

export function getMe() {
  return apiFetchClient<MeResponse>("/api/proxy/auth/me", { method: "GET" });
}