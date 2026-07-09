import type { SubmissionHistoryItem } from "@/lib/api/submission";

export type FinalParticipation = {
  participating?: boolean;
  team_id?: number | null;
  role?: string | null;
};

export type RunRow = {
  key: string;
  runId: string;
  name: string;
  status: "SUCCEEDED" | "RUNNING" | "FAILED" | "PENDING";
  startedAt: string;
  finishedAt?: string;
};

export type SubmissionRow = {
  key: string;
  id: string;
  publicScore?: number;
  privateScore?: number;
  finalScore?: number;
  status: "EVALUATING" | "SCORED" | "FAILED";
  createdAt: string;
};

export type SubmissionHistoryList = SubmissionHistoryItem[];