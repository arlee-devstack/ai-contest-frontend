import { expect, test } from "@playwright/test";
import type { LeaderboardEntry } from "../../lib/api/leaderboard.client";
import { rankFinalLeaderboardByScore } from "../../components/contest/finalLeaderboard.utils";

function entry(
  teamId: number,
  publicScore: number,
  finalScore: number
): LeaderboardEntry {
  return {
    rank: teamId,
    contest_id: 1,
    team_id: teamId,
    team_name: `팀 ${teamId}`,
    scope: "FINAL",
    best_score: finalScore,
    public_score: publicScore,
    private_score: null,
    final_score: finalScore,
    public_leaderboard_id: null,
    private_leaderboard_id: null,
    final_leaderboard_id: null,
    public_submission_id: null,
    private_submission_id: null,
    final_submission_id: null,
    last_scored_at: null,
    updated_at: "2026-01-01T00:00:00Z",
  };
}

test("본선 점수가 같은 팀에 같은 순위를 부여한다", () => {
  const ranked = rankFinalLeaderboardByScore(
    [entry(3, 0.7, 0.8), entry(1, 0.9, 1), entry(4, 0.6, 0.7), entry(2, 0.8, 0.8)],
    "FINAL"
  );

  expect(ranked.map(({ team_id, rank }) => [team_id, rank])).toEqual([
    [1, 1],
    [3, 2],
    [2, 2],
    [4, 4],
  ]);
});

test("public 리더보드는 public 점수를 기준으로 순위를 계산한다", () => {
  const ranked = rankFinalLeaderboardByScore(
    [entry(1, 0.5, 1), entry(2, 0.8, 0.7), entry(3, 0.8, 0.6)],
    "PUBLIC"
  );

  expect(ranked.map(({ team_id, rank }) => [team_id, rank])).toEqual([
    [2, 1],
    [3, 1],
    [1, 3],
  ]);
});
