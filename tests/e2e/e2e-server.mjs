import http from "node:http";
import { spawn } from "node:child_process";

const backendPort = 3100;
const frontendPort = 3101;
const now = "2026-06-09T00:00:00.000Z";

const contest = {
  id: 1,
  slug: "astronomy-ai-2026",
  title: "천문우주 AI 경진대회",
  summary: "천문 데이터 기반 AI 모델 경진대회",
  description: "<p>대회 개요와 규칙을 안내합니다.</p>",
  description_format: "html",
  opened_at: "2026-01-01T00:00:00.000Z",
  registration_deadline_at: "2026-12-31T23:59:59.000Z",
  has_preliminary: true,
  has_preliminary_labeling: true,
  preliminary_start_at: "2026-01-01T00:00:00.000Z",
  preliminary_end_at: "2026-12-31T23:59:59.000Z",
  preliminary_result_at: "2026-12-31T23:59:59.000Z",
  final_start_at: "2026-01-01T00:00:00.000Z",
  final_end_at: "2026-12-31T23:59:59.000Z",
  final_result_at: "2026-12-31T23:59:59.000Z",
  start_at: "2026-01-01T00:00:00.000Z",
  end_at: "2026-12-31T23:59:59.000Z",
  is_active: true,
  submission_limit_count: 5,
  submission_limit_reset_time: "00:00:00",
  status: "ONGOING",
  created_at: now,
};

const qnaItem = {
  id: 1,
  contest_id: 1,
  contest_title: contest.title,
  title: "데이터셋 문의",
  content: "<p>데이터셋을 확인하고 싶습니다.</p>",
  is_private: false,
  status: "OPEN",
  author_display_name: "테스트 사용자",
  created_at: now,
  updated_at: now,
  user_id: 1,
  team_id: 10,
  answer: null,
  attachments_json: [],
};

function sendJson(res, body, status = 200) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

const backend = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${backendPort}`);
  const path = url.pathname;
  console.log(`[mock-backend]  `);

  if (path === "/api/v1/auth/me") {
    return sendJson(res, {
      user: {
        id: 1,
        email: "admin@example.com",
        username: "admin",
        name: "관리자",
      },
      role: "ADMIN",
    });
  }

  if (path === "/api/v1/contests") return sendJson(res, [contest]);
  if (path === "/api/v1/contests/1") return sendJson(res, contest);

  if (path === "/api/v1/contests/1/me/participation") {
    return sendJson(res, {
      contest_id: 1,
      user_id: 1,
      participating: true,
      team_id: 10,
      member_type: "LEADER",
      role: "FINALIST",
    });
  }

  if (path === "/api/v1/me/contests") {
    return sendJson(res, [
      {
        contest_id: 1,
        title: contest.title,
        status: "ONGOING",
        start_at: contest.start_at,
        end_at: contest.end_at,
        team_id: 10,
        member_type: "LEADER",
        role: "FINALIST",
      },
    ]);
  }

  if (path === "/api/v1/me/qna") return sendJson(res, [qnaItem]);

  if (path === "/api/v1/notices") {
    return sendJson(res, {
      items: [
        {
          id: 1,
          contest_id: 1,
          title: "예선 일정 안내",
          is_published: true,
          created_at: now,
          updated_at: now,
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
    });
  }

  if (path === "/api/v1/notices/1") {
    return sendJson(res, {
      id: 1,
      contest_id: 1,
      title: "예선 일정 안내",
      content_html: "<p>예선 일정을 안내합니다.</p>",
      is_published: true,
      created_at: now,
      updated_at: now,
      attachments_json: [],
    });
  }

  if (path === "/api/v1/qna") return sendJson(res, [qnaItem]);
  if (path === "/api/v1/qna/1") return sendJson(res, qnaItem);

  if (path === "/api/v1/prelim-scores/contests/1/leaderboard") {
    return sendJson(res, {
      contest_id: 1,
      leaderboards: {
        AI: [],
        SPACE: [],
        LABELING: [],
        TOTAL: [
          {
            rank: 1,
            team_id: 10,
            team_name: "Team Alpha",
            score: 95,
            submitted_at: now,
          },
        ],
      },
      my_team: {
        team_id: 10,
        team_name: "Team Alpha",
        total_rank: 1,
        total_score: 95,
      },
    });
  }

  if (path === "/api/v1/submissions/contests/1/teams/10") {
    return sendJson(res, [
      {
        id: 100,
        contest_id: 1,
        team_id: 10,
        user_id: 1,
        filename: "submission.csv",
        storage_path: "/submission/submission.csv",
        status: "SUCCESS",
        submitted_at: now,
        scoring_started_at: now,
        scoring_finished_at: now,
        error_message: null,
        public_score: 0.95,
        private_score: 0.93,
        final_score: 0.94,
      },
    ]);
  }

  if (path === "/api/v1/admin/contests/1/participants") {
    return sendJson(res, {
      items: [
        {
          team_id: 10,
          team_name: "Team Alpha",
          member_count: 2,
          leader_display_name: "관리자",
          leader_email: "admin@example.com",
          stage: "final",
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
      prelim_total: 0,
      final_total: 1,
      max_participants: 100,
      final_team_limit: 20,
    });
  }

  if (path === "/api/v1/admin/contests/1/prelim-quizzes") return sendJson(res, []);
  if (path === "/api/v1/admin/contests/1/final-submissions/teams") {
    return sendJson(res, []);
  }

  return sendJson(res, {});
});

backend.listen(backendPort, "127.0.0.1", () => {
  const frontend = spawn("yarn", ["dev", "-p", String(frontendPort)], {
    stdio: "inherit",
    env: {
      ...process.env,
      BACKEND_BASE_URL: `http://127.0.0.1:${backendPort}`,
      NEXT_PUBLIC_BACKEND_BASE_URL: `http://127.0.0.1:${backendPort}`,
    },
  });

  const shutdown = () => {
    frontend.kill("SIGTERM");
    backend.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  frontend.on("exit", (code) => {
    backend.close(() => process.exit(code ?? 0));
  });
});
