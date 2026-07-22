"use client";
import { apiFetchClient, apiGetClient } from "./apiFetch.client";
import type { Role } from "@/types/auth";

export type MeResponse = {
  id: string;
  email: string;
  name?: string;
  role: Role; // "ADMIN" | ...
};

export function getMe() {
  return apiGetClient<MeResponse>("/api/proxy/auth/me", { method: "GET" });
}

export function updateMyName(name: string) {
  return apiFetchClient<MeResponse>("/api/proxy/auth/me", {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}
