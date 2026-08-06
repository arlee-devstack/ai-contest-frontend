import { expect, test } from "@playwright/test";
import type { PrelimLeaderboardEntry } from "../../lib/api/prelimLeaderboard.client";
import { rankPrelimLeaderboardByScore } from "../../components/contest/prelim/prelimLeaderboard.utils";

function entry(teamId: number, score: number): PrelimLeaderboardEntry {
  return {
    rank: teamId,
    team_id: teamId,
    team_name: `팀 ${teamId}`,
    quiz_type: "TOTAL",
    score,
    correct_count: 0,
    wrong_count: 0,
    total_count: 0,
    duration_seconds: 0,
    submitted_at: null,
  };
}

test("점수가 같은 팀에 같은 순위를 부여한다", () => {
  const ranked = rankPrelimLeaderboardByScore([
    entry(3, 80),
    entry(1, 100),
    entry(4, 70),
    entry(2, 80),
  ]);

  expect(ranked.map(({ team_id, rank }) => [team_id, rank])).toEqual([
    [1, 1],
    [3, 2],
    [2, 2],
    [4, 4],
  ]);
});

test("총점이 같으면 천문우주퀴즈 점수가 높은 팀을 위로 정렬한다", () => {
  const tieBreakScoreByTeamId = new Map([
    [3, 90],
    [2, 60],
  ]);

  const ranked = rankPrelimLeaderboardByScore(
    [entry(3, 80), entry(1, 100), entry(4, 70), entry(2, 80)],
    tieBreakScoreByTeamId
  );

  expect(ranked.map(({ team_id, rank }) => [team_id, rank])).toEqual([
    [1, 1],
    [3, 2],
    [2, 2],
    [4, 4],
  ]);
});
