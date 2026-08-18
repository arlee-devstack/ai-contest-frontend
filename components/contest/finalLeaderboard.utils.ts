import type {
  LeaderboardEntry,
  LeaderboardScope,
} from "@/lib/api/leaderboard.client";

function getRankingScore(
  item: LeaderboardEntry,
  scope: Extract<LeaderboardScope, "PUBLIC" | "FINAL">
) {
  return scope === "FINAL"
    ? item.final_score ?? item.best_score
    : item.public_score ?? item.best_score;
}

export function rankFinalLeaderboardByScore(
  items: LeaderboardEntry[],
  scope: Extract<LeaderboardScope, "PUBLIC" | "FINAL">,
  higherIsBetter = true
): LeaderboardEntry[] {
  let previousScore: number | null | undefined;
  let currentRank = 0;

  return [...items]
    .sort((a, b) => {
      const aScore = getRankingScore(a, scope);
      const bScore = getRankingScore(b, scope);

      if (aScore == null) return bScore == null ? 0 : 1;
      if (bScore == null) return -1;
      return higherIsBetter ? bScore - aScore : aScore - bScore;
    })
    .map((item, index) => {
      const score = getRankingScore(item, scope);
      if (score == null) return { ...item, rank: 0 };

      if (previousScore === undefined || score !== previousScore) {
        currentRank = index + 1;
        previousScore = score;
      }

      return { ...item, rank: currentRank };
    });
}
