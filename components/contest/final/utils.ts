import type { SubmissionHistoryItem } from "@/lib/api/submission";
import type { SubmissionRow } from "./types";

export function isToday(dateString: string): boolean {
  const d = new Date(dateString);
  const now = new Date();

  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function countTodaySubmissions(items: SubmissionHistoryItem[]): number {
  return items.filter((item) => isToday(item.submitted_at)).length;
}

export function hasActiveSubmission(items: SubmissionHistoryItem[]): boolean {
  return items.some(
    (item) => item.status === "PENDING" || item.status === "RUNNING"
  );
}

export function mapSubmissionRows(
  submissionHistory: SubmissionHistoryItem[]
): SubmissionRow[] {
  return submissionHistory.map((item) => ({
    key: String(item.id),
    id: String(item.id),
    publicScore: item.public_score ?? undefined,
    privateScore: item.private_score ?? undefined,
    finalScore: item.final_score ?? undefined,
    status:
      item.status === "SUCCESS"
        ? "SCORED"
        : item.status === "FAILED"
          ? "FAILED"
          : "EVALUATING",
    createdAt: new Date(item.submitted_at).toLocaleString("ko-KR"),
  }));
}