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

    if (path === "/api/proxy/contests/1/prelim-quizzes/access") {
      const quizType = url.searchParams.get("quizType") === "SPACE" ? "SPACE" : "AI";
      return json(route, {
        can_access: true,
        reason: null,
        quiz_id: quizType === "AI" ? 11 : 12,
        quiz_type: quizType,
        title: quizType + " 퀴즈",
        description: quizType + " 예선 문제",
        duration_seconds: quizType === "AI" ? 600 : 300,
      });
    }

    if (path === "/api/proxy/contests/1/prelim-quizzes/start") {
      const quizType = (route.request().postDataJSON() as { quiz_type?: string }).quiz_type === "SPACE"
        ? "SPACE"
        : "AI";
      return json(route, {
        submission_id: quizType === "AI" ? 101 : 102,
        quiz_id: quizType === "AI" ? 11 : 12,
        quiz_type: quizType,
        title: quizType + " 퀴즈",
        description: quizType + " 예선 문제",
        started_at: "2099-01-01T00:00:00.000Z",
        expires_at: "2099-01-01T00:10:00.000Z",
        duration_seconds: quizType === "AI" ? 600 : 300,
        total_questions: 2,
        answered_count: 0,
        active_question_index: 0,
        selected_choice_ids: [],
        question_progress: [
          { index: 0, order_no: 1, answered: false },
          { index: 1, order_no: 2, answered: false },
        ],
        current_question: {
          id: 1001,
          question_text: "배점이 다른 테스트 문제",
          image_url: null,
          order_no: 1,
          points: 5,
          choices: [
            { id: 1, choice_text: "첫 문항 선택지 A", order_no: 1 },
            { id: 2, choice_text: "첫 문항 선택지 B", order_no: 2 },
          ],
        },
      });
    }

    if (
      path ===
        "/api/proxy/prelim-quizzes/submissions/101/answers/1001" &&
      route.request().method() === "PUT"
    ) {
      return json(route, {
        submission_id: 101,
        question_id: 1001,
        choice_id: 1,
        choice_ids: [1],
        saved: true,
        answered_count: 1,
        total_questions: 2,
        active_question_index: 0,
        selected_choice_ids: [1],
        question_progress: [
          { index: 0, order_no: 1, answered: true },
          { index: 1, order_no: 2, answered: false },
        ],
        current_question: {
          id: 1001,
          question_text: "배점이 다른 테스트 문제",
          image_url: null,
          order_no: 1,
          points: 5,
          choices: [
            { id: 1, choice_text: "첫 문항 선택지 A", order_no: 1 },
            { id: 2, choice_text: "첫 문항 선택지 B", order_no: 2 },
          ],
        },
      });
    }

    if (
      path ===
      "/api/proxy/prelim-quizzes/submissions/101/questions/0"
    ) {
      return json(route, {
        submission_id: 101,
        total_questions: 2,
        answered_count: 1,
        active_question_index: 0,
        selected_choice_ids: [1],
        question_progress: [
          { index: 0, order_no: 1, answered: true },
          { index: 1, order_no: 2, answered: false },
        ],
        current_question: {
          id: 1001,
          question_text: "배점이 다른 테스트 문제",
          image_url: null,
          order_no: 1,
          points: 5,
          choices: [
            { id: 1, choice_text: "첫 문항 선택지 A", order_no: 1 },
            { id: 2, choice_text: "첫 문항 선택지 B", order_no: 2 },
          ],
        },
      });
    }

    if (
      path ===
      "/api/proxy/prelim-quizzes/submissions/101/questions/1"
    ) {
      return json(route, {
        submission_id: 101,
        total_questions: 2,
        answered_count: 1,
        active_question_index: 1,
        selected_choice_ids: [],
        question_progress: [
          { index: 0, order_no: 1, answered: true },
          { index: 1, order_no: 2, answered: false },
        ],
        current_question: {
          id: 1002,
          question_text: "서버가 내려준 두 번째 문제",
          image_url: null,
          order_no: 2,
          points: 3,
          choices: [
            { id: 3, choice_text: "두 번째 선택지 A", order_no: 1 },
            { id: 4, choice_text: "두 번째 선택지 B", order_no: 2 },
          ],
        },
      });
    }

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
      return json(route, { items: [] });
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

test("shows independent quiz durations and question points", async ({ page }) => {
  await page.goto("/contests/1/prelim?tab=quiz");
  await expect(page.getByText("제한시간: 10분", { exact: true })).toBeVisible();
  await expect(page.getByText("제한시간: 5분", { exact: true })).toBeVisible();

  await page.goto("/contests/1/prelim/quiz/ai");
  await expect(page.getByText("제한시간: 10:00", { exact: true })).toBeVisible();
  await expect(page.getByText("5점", { exact: true })).toBeVisible();
  await expect(page.getByText("배점이 다른 테스트 문제")).toBeVisible();
});

test("navigates to any preliminary question while storing one body at a time", async ({ page }) => {
  await page.goto("/contests/1/prelim/quiz/ai");

  await expect(page.getByText("배점이 다른 테스트 문제")).toBeVisible();
  await expect(page.getByText("서버가 내려준 두 번째 문제")).not.toBeVisible();

  const storedSession = await page.evaluate(() =>
    sessionStorage.getItem("prelimQuizSubmission:1:AI:1")
  );
  expect(storedSession).not.toBeNull();
  expect(storedSession).toContain('"submissionId":101');
  expect(storedSession).not.toContain("question_text");
  await expect(page.getByRole("button", { name: "2", exact: true })).toBeEnabled();

  await page.getByRole("checkbox", { name: /첫 문항 선택지 A/ }).check();

  await expect(page.getByText("배점이 다른 테스트 문제")).toBeVisible();
  await expect(page.getByText("답변 완료: 1 / 2")).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: /첫 문항 선택지 A/ })
  ).toBeChecked();
  await expect(page.getByRole("button", { name: "다음 문제" })).toBeEnabled();

  await page.getByRole("button", { name: "2", exact: true }).click();
  await expect(page.getByText("서버가 내려준 두 번째 문제")).toBeVisible();

  await page.getByRole("button", { name: "이전 문제" }).click();
  await expect(page.getByText("배점이 다른 테스트 문제")).toBeVisible();
});

test("auto-submits a stored in-progress preliminary submission on re-entry", async ({ page }) => {
  let autoSubmitCalls = 0;
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "prelimQuizSubmission:1:AI:1",
      JSON.stringify({
        submissionId: 101,
        contestId: "1",
        quizType: "AI",
        userId: 1,
      })
    );
  });
  await page.route(
    "**/api/proxy/prelim-quizzes/submissions/101",
    (route) =>
      json(route, {
        submission_id: 101,
        status: "IN_PROGRESS",
      })
  );
  await page.route(
    "**/api/proxy/prelim-quizzes/submissions/101/submit?auto_submit=true",
    (route) => {
      autoSubmitCalls += 1;
      return json(route, {
        submission_id: 101,
        status: "AUTO_SUBMITTED",
        submitted_at: now,
      });
    }
  );

  await page.goto("/contests/1/prelim?tab=quiz");

  await expect(
    page.getByText("페이지 이탈로 인해 기존 응시가 자동 제출되었습니다.")
  ).toBeVisible();
  await expect.poll(() => autoSubmitCalls).toBe(1);
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem("prelimQuizSubmission:1:AI:1")
    )
  ).toBeNull();
});

test("warns before leaving a preliminary quiz and auto-submits once", async ({ page }) => {
  let submitCalls = 0;
  await page.route(
    "**/api/proxy/prelim-quizzes/submissions/101/submit?auto_submit=true",
    (route) => {
      submitCalls += 1;
      return json(route, {
        submission_id: 101,
        status: "AUTO_SUBMITTED",
        submitted_at: now,
      });
    }
  );

  await page.goto("/contests/1/prelim/quiz/ai");
  await expect(page.getByText("배점이 다른 테스트 문제")).toBeVisible();

  await page.evaluate(() => {
    const link = document.createElement("a");
    link.id = "quiz-exit-test-link";
    link.href = "/contests/1/prelim?tab=quiz";
    link.textContent = "예선으로 이동";
    document.body.appendChild(link);
  });

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.locator("#quiz-exit-test-link").click();
  await expect(page).toHaveURL(/\/prelim\/quiz\/ai$/);
  expect(submitCalls).toBe(0);

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#quiz-exit-test-link").click();
  await expect(page).toHaveURL(/\/prelim\?tab=quiz$/);
  await expect.poll(() => submitCalls).toBe(1);
});

test("auto-submits a preliminary quiz when reload is confirmed", async ({ page }) => {
  let submitCalls = 0;
  await page.route(
    "**/api/proxy/prelim-quizzes/submissions/101",
    (route) =>
      json(route, {
        submission_id: 101,
        status: "AUTO_SUBMITTED",
      })
  );
  await page.route(
    "**/api/proxy/prelim-quizzes/submissions/101/submit?auto_submit=true",
    (route) => {
      submitCalls += 1;
      return json(route, {
        submission_id: 101,
        status: "AUTO_SUBMITTED",
        submitted_at: now,
      });
    }
  );

  await page.goto("/contests/1/prelim/quiz/ai");
  await page.getByRole("checkbox", { name: /첫 문항 선택지 A/ }).check();
  await expect(page.getByText("답변 완료: 1 / 2")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.reload();

  await expect.poll(() => submitCalls).toBe(1);
});

test("blocks copying and shields an inactive preliminary quiz", async ({ page }) => {
  await page.goto("/contests/1/prelim/quiz/ai");
  await expect(page.getByText("배점이 다른 테스트 문제")).toBeVisible();

  const copyWasBlocked = await page.evaluate(() => {
    const event = new ClipboardEvent("copy", {
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(copyWasBlocked).toBe(true);

  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(page.getByText("화면 보호 중")).toBeVisible();

  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("화면 보호 중")).not.toBeVisible();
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
  await page.getByRole("tab", { name: "본선" }).click();
  await expect(
    page.getByRole("button", { name: "본선 점수 Excel" })
  ).toBeVisible();
});

test("deletes only the selected quiz submission after confirmation", async ({ page }) => {
  let aiSubmissionExists = true;
  let deleteCalls = 0;
  let aiAnalyticsCalls = 0;

  const quizzes = [
    { id: 11, contest_id: 1, quiz_type: "AI", title: "AI 퀴즈", description: "AI 문제", duration_seconds: 600, is_active: true, created_at: now, updated_at: now },
    { id: 12, contest_id: 1, quiz_type: "SPACE", title: "SPACE 퀴즈", description: "천문우주 문제", duration_seconds: 300, is_active: true, created_at: now, updated_at: now },
  ];

  await page.route("**/api/proxy/admin/contests/1/prelim-quizzes", (route) =>
    json(route, quizzes)
  );
  await page.route("**/api/proxy/admin/contests/1/prelim-quizzes/11/questions", (route) =>
    json(route, [{ id: 1100, question_text: "AI 분석 문제", image_key: null, image_url: null, order_no: 1, points: 5, is_active: true, choices: [{ id: 11000, choice_text: "정답", order_no: 1, is_correct: true }] }])
  );
  await page.route("**/api/proxy/admin/contests/1/prelim-quizzes/12/questions", (route) =>
    json(route, [{ id: 1200, question_text: "SPACE 분석 문제", image_key: null, image_url: null, order_no: 1, points: 3, is_active: true, choices: [{ id: 12000, choice_text: "정답", order_no: 1, is_correct: true }] }])
  );

  const submission = (isAi: boolean) => ({
    submission_id: isAi ? 501 : 601, team_id: isAi ? 51 : 61, team_name: isAi ? "AI Team" : "SPACE Team",
    user_id: isAi ? 501 : 601, user_name: isAi ? "AI 사용자" : "SPACE 사용자",
    user_email: isAi ? "ai" + ".com" : "space" + ".com", status: "SUBMITTED",
    score: isAi ? 5 : 3, correct_count: 1, wrong_count: 0, total_count: 1, duration_seconds: 120,
    started_at: now, submitted_at: now, answers: [],
  });
  const analytics = (isAi: boolean) => {
    const submissions = isAi && !aiSubmissionExists ? [] : [submission(isAi)];
    return { contest_id: 1, quiz_id: isAi ? 11 : 12, quiz_type: isAi ? "AI" : "SPACE",
      title: isAi ? "AI 퀴즈" : "SPACE 퀴즈", total_questions: 1,
      submission_count: submissions.length, graded_submission_count: submissions.length,
      average_score: submissions.length ? (isAi ? 5 : 3) : null,
      average_correct_count: submissions.length ? 1 : null, average_duration_seconds: submissions.length ? 120 : null,
      questions: [], submissions };
  };

  await page.route("**/api/proxy/admin/contests/1/prelim-quizzes/11/analytics", (route) => {
    aiAnalyticsCalls += 1;
    return json(route, analytics(true));
  });
  await page.route("**/api/proxy/admin/contests/1/prelim-quizzes/12/analytics", (route) =>
    json(route, analytics(false))
  );
  await page.route("**/api/proxy/admin/contests/1/prelim-quizzes/11/submissions/501", async (route) => {
    deleteCalls += 1;
    aiSubmissionExists = false;
    await new Promise((resolve) => setTimeout(resolve, 100));
    return route.fulfill({ status: 204 });
  });

  await page.goto("/admin/contests/1");
  await page.getByRole("tab", { name: "예선" }).click();
  await expect(page.getByText("AI Team")).toBeVisible();

  await page.getByRole("button", { name: "제출 삭제" }).click();
  await expect(page.getByText("예선 퀴즈 제출을 삭제하시겠습니까?")).toBeVisible();
  await expect(page.getByText("ai" + ".com")).toBeVisible();
  await page.getByRole("button", { name: "취소", exact: true }).click();
  expect(deleteCalls).toBe(0);

  await page.getByRole("button", { name: "제출 삭제" }).click();
  await page.getByRole("button", { name: "삭제", exact: true }).click();
  await expect(page.getByText("예선 퀴즈 제출을 삭제했습니다. 해당 참가자는 다시 응시할 수 있습니다.")).toBeVisible();
  await expect(page.getByText("AI Team")).not.toBeVisible();
  expect(deleteCalls).toBe(1);
  expect(aiAnalyticsCalls).toBeGreaterThanOrEqual(2);

  await page.getByText("천문우주 퀴즈", { exact: true }).last().click();
  await expect(page.getByText("SPACE Team")).toBeVisible();
});
