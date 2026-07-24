import { apiFetchClient } from "@/lib/api/apiFetch.client";
import type { QuizType } from "@/components/contest/prelim/types";

export interface PrelimMyResultChoice {
  id: number;
  choice_text: string;
  order_no: number;
  is_selected: boolean;
  is_correct: boolean;
}

export interface PrelimMyResultQuestion {
  id: number;
  question_text: string;
  image_url: string | null;
  order_no: number;
  points?: number | null;
  selected_choice_ids: number[];
  correct_choice_ids: number[];
  is_correct: boolean;
  choices: PrelimMyResultChoice[];
}

export interface PrelimMyResultQuiz {
  submission_id: number;
  quiz_id: number;
  quiz_type: QuizType;
  title: string;
  status: string;
  score: number;
  correct_count: number;
  wrong_count: number;
  total_count: number;
  submitted_at: string | null;
  questions: PrelimMyResultQuestion[];
}

export interface PrelimMyResultResponse {
  contest_id: number;
  quizzes: PrelimMyResultQuiz[];
}

type ProxyResponse<T> = T | { data: T };

export async function getPrelimMyResult(contestId: number) {
  const res = await apiFetchClient<ProxyResponse<PrelimMyResultResponse>>(
    `/api/proxy/contests/${contestId}/prelim-my-result`,
    {
      method: "GET",
      credentials: "include",
    }
  );

  return "data" in res ? res.data : res;
}
