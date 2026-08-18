import type {
  PrelimLeaderboardEntry,
  PrelimLeaderboardMergedRow,
  PrelimLeaderboardResponse,
} from "@/lib/api/prelimLeaderboard.client";

export function formatScore(value?: number | null) {
  if (value === null || value === undefined) return "-";
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function formatDuration(seconds?: number | null) {
  if (seconds === null || seconds === undefined) return "-";

  const total = Math.max(0, Math.floor(seconds));
  const min = Math.floor(total / 60);
  const sec = total % 60;

  return `${min}분 ${sec.toString().padStart(2, "0")}초`;
}

export function formatSubmittedAt(value?: string | null) {
  if (!value) return "-";

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";

  return d.toLocaleString("ko-KR");
}

function indexByTeamId(items: PrelimLeaderboardEntry[]) {
  return new Map(items.map((item) => [item.team_id, item]));
}

export function rankPrelimLeaderboardByScore(
  items: PrelimLeaderboardEntry[],
  tieBreakScoreByTeamId?: Map<number, number>
): PrelimLeaderboardEntry[] {
  const submitted = items.filter((item) => item.submitted_at != null);
  const unsubmitted = items.filter((item) => item.submitted_at == null);

  let previousScore: number | undefined;
  let currentRank = 0;

  const ranked = [...submitted]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;

      if (tieBreakScoreByTeamId) {
        const bTie = tieBreakScoreByTeamId.get(b.team_id) ?? 0;
        const aTie = tieBreakScoreByTeamId.get(a.team_id) ?? 0;
        if (bTie !== aTie) return bTie - aTie;
      }

      return 0;
    })
    .map((item, index) => {
      if (previousScore === undefined || item.score !== previousScore) {
        currentRank = index + 1;
        previousScore = item.score;
      }

      return { ...item, rank: currentRank };
    });

  const unranked = unsubmitted.map((item) => ({ ...item, rank: 0 }));

  return [...ranked, ...unranked];
}

export function applyScoreTiedRanks(
  data: PrelimLeaderboardResponse
): PrelimLeaderboardResponse {
  const rankedAI = rankPrelimLeaderboardByScore(data.leaderboards.AI ?? []);
  const rankedSpace = rankPrelimLeaderboardByScore(data.leaderboards.SPACE ?? []);
  const rankedLabeling = rankPrelimLeaderboardByScore(
    data.leaderboards.LABELING ?? []
  );
  const spaceScoreByTeamId = new Map(
    (data.leaderboards.SPACE ?? []).map((item) => [item.team_id, item.score])
  );
  const rankedTotal = rankPrelimLeaderboardByScore(
    data.leaderboards.TOTAL ?? [],
    spaceScoreByTeamId
  );
  const rankedByCategory = {
    AI: indexByTeamId(rankedAI),
    SPACE: indexByTeamId(rankedSpace),
    LABELING: indexByTeamId(rankedLabeling),
    TOTAL: indexByTeamId(rankedTotal),
  };
  const myTeam = data.my_team
    ? {
        ...data.my_team,
        AI: data.my_team.AI
          ? { ...data.my_team.AI, rank: rankedByCategory.AI.get(data.my_team.team_id)?.rank ?? data.my_team.AI.rank }
          : null,
        SPACE: data.my_team.SPACE
          ? { ...data.my_team.SPACE, rank: rankedByCategory.SPACE.get(data.my_team.team_id)?.rank ?? data.my_team.SPACE.rank }
          : null,
        LABELING: data.my_team.LABELING
          ? { ...data.my_team.LABELING, rank: rankedByCategory.LABELING.get(data.my_team.team_id)?.rank ?? data.my_team.LABELING.rank }
          : data.my_team.LABELING,
        TOTAL: data.my_team.TOTAL
          ? { ...data.my_team.TOTAL, rank: rankedByCategory.TOTAL.get(data.my_team.team_id)?.rank ?? data.my_team.TOTAL.rank }
          : null,
      }
    : null;

  return {
    ...data,
    leaderboards: {
      AI: rankedAI,
      SPACE: rankedSpace,
      ...(data.has_preliminary_labeling ? { LABELING: rankedLabeling } : {}),
      TOTAL: rankedTotal,
    },
    my_team: myTeam,
  };
}

export function mergePrelimLeaderboards(
  data: PrelimLeaderboardResponse | null
): PrelimLeaderboardMergedRow[] {
  if (!data?.leaderboards) return [];

  const aiMap = indexByTeamId(data.leaderboards.AI ?? []);
  const spaceMap = indexByTeamId(data.leaderboards.SPACE ?? []);
  const labelingMap = indexByTeamId(data.leaderboards.LABELING ?? []);
  const totalItems = data.leaderboards.TOTAL ?? [];

  return totalItems.map((total) => {
    const ai = aiMap.get(total.team_id);
    const space = spaceMap.get(total.team_id);
    const labeling = labelingMap.get(total.team_id);

    return {
      rank: total.rank,
      team_id: total.team_id,
      team_name: total.team_name,

      ai_score: ai?.score ?? 0,
      ai_correct_count: ai?.correct_count ?? 0,
      ai_total_count: ai?.total_count ?? 0,

      space_score: space?.score ?? 0,
      space_correct_count: space?.correct_count ?? 0,
      space_total_count: space?.total_count ?? 0,

      labeling_score: labeling?.score ?? 0,

      total_score: total.score ?? 0,
      total_correct_count: total.correct_count ?? 0,
      total_total_count: total.total_count ?? 0,

      duration_seconds: total.duration_seconds ?? 0,
      submitted_at: total.submitted_at ?? null,
    };
  });
}
