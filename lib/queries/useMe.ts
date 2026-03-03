// lib/queries/useMe.ts
import type { Role } from "@/types/auth";
import { useQuery } from "@tanstack/react-query";
import { apiGetClient } from "@/lib/api/apiFetch.client";

export type MeResponse = {
  user: {
    id: number;
    email: string;
    username: string;
    name: string;
  };
  role: Role; // ✅ string -> Role
};

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => apiGetClient<MeResponse>("/api/proxy/auth/me"),
    staleTime: 1000 * 60 * 5, 
    retry: false,
  });
}