import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type ServerTimeResponse = {
  now: string;
};

export async function getServerTime() {
  return apiFetchClient<ServerTimeResponse>("/api/server-time", {
    method: "GET",
    cache: "no-store",
  });
}
