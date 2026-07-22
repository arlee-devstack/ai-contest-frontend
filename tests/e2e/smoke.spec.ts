import { expect, test, type Page, type Route } from "@playwright/test";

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

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function mockApi(page: Page) {
  await page.context().route("**/api/proxy/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (path === "/api/proxy/auth/me") {
      return json(route, {
        user: {
          id: 1,
          email: "admin@example.com",
          username: "admin",
          name: "관리자",
        },
        role: "ADMIN",
      });
    }

    if (path === "/api/proxy/contests") return json(route, [contest]);
    if (path === "/api/proxy/contests/1") return json(route, contest);

    if (path === "/api/proxy/contests/1/me/participation") {
      return json(route, {
        contest_id: 1,
        user_id: 1,
        participating: true,
        team_id: 10,
        member_type: "LEADER",
        role: "FINALIST",
      });
    }

    if (path === "/api/proxy/me/contests") {
      return json(route, [
        {
          contest_id: 1,
          title: contest.title,
          status: "ONGOING",
          start_at: contest.start_at,
          end_at: contest.end_at,
          team_id: 10,
          member_type: "LEADER",
          role: "FINALIST",
          scores: {
            prelim: {
              ai_score: 8,
              space_score: 7,
              labeling_score: 4.5,
              total_score: 19.5,
              correct_count: 15,
              wrong_count: 5,
              total_count: 20,
              duration_seconds: 300,
            },
            final: {
              public_score: 0.8,
              private_score: null,
              final_score: null,
              last_scored_at: now,
              updated_at: now,
            },
          },
        },
      ]);
    }

    if (path === "/api/proxy/me/qna") return json(route, [qnaItem]);

    if (path === "/api/proxy/notices") {
      return json(route, {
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

    if (path === "/api/proxy/notices/1") {
      return json(route, {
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

    if (path === "/api/proxy/qna") return json(route, [qnaItem]);
    if (path === "/api/proxy/qna/1") return json(route, qnaItem);

    if (path === "/api/proxy/contests/1/prelim-leaderboard") {
      return json(route, {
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

    if (path === "/api/proxy/submissions/contests/1/teams/10") {
      return json(route, [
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

    if (path === "/api/proxy/admin/contests/1/participants") {
      return json(route, {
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

    if (path === "/api/proxy/admin/contests/1/prelim-quizzes") return json(route, []);
    if (path === "/api/proxy/admin/contests/1/final-submissions/teams") {
      return json(route, []);
    }

    return json(route, {});
  });
}

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("renders public landing and contest discovery pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("천문우주 AI 경진대회").first()).toBeVisible();

  await page.goto("/contests");
  await expect(page.getByPlaceholder("검색")).toBeVisible();
  await expect(page.getByText("천문우주 AI 경진대회").first()).toBeVisible();
});

test("renders contest detail tabs with mocked contest data", async ({ page }) => {
  await page.goto("/contests/1");
  await expect(page.getByRole("heading", { name: "천문우주 AI 경진대회" }).first()).toBeVisible();

  await page.goto("/contests/1/prelim");
  await expect(page.getByText("예선").first()).toBeVisible();

  await page.goto("/contests/1/leaderboard");
  await expect(page.getByText("리더보드").first()).toBeVisible();

  await page.goto("/contests/1/final");
  await expect(page.getByText("Notebook").or(page.getByText("제출"))).toBeVisible();
});

test("renders notice, qna, and my page flows", async ({ page }) => {
  await page.goto("/contests/1/notices");
  await expect(page.getByText("예선 일정 안내")).toBeVisible();

  await page.goto("/contests/1/qna");
  await expect(page.getByText("데이터셋 문의")).toBeVisible();

  await page.goto("/mypage");
  await expect(page.getByText("관리자님의 활동을 한눈에 확인하세요.")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "예선 총점" })).toBeVisible();
  await expect(page.getByText("19.5", { exact: true })).toBeVisible();
  await expect(page.getByText("Public 0.8", { exact: true })).toBeVisible();
  await expect(page.getByText("데이터셋 문의")).toBeVisible();
});

test("renders admin contest management", async ({ page }) => {
  await page.goto("/admin/contests");
  await expect(page.getByRole("heading", { name: "경진대회 목록" })).toBeVisible();
  await expect(page.getByText("천문우주 AI 경진대회")).toBeVisible();

  await page.goto("/admin/contests/1");
  await expect(page.getByRole("tab", { name: "참가자" })).toBeVisible();
});
