export type PrelimQuizKind = "AI" | "AEROSPACE";
export type ApiQuizType = "AI" | "SPACE";

export type QuizStatus = "DRAFT" | "COMPLETED";
export const DEFAULT_PRELIM_QUIZ_DURATION_SECONDS = 300;
export const DEFAULT_PRELIM_QUESTION_POINTS = 1;

export function positiveIntegerOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : fallback;
}

// =========================
// UI 전용 타입
// =========================
export interface PrelimChoice {
  id: string;
  choice_text: string;
  order_no: number;
  is_correct: boolean;
}

export interface PrelimQuestion {
  id: string;
  question_text: string;
  image_key?: string | null;
  image_url?: string | null;
  order_no: number;
  points: number;
  is_active?: boolean;
  choices: PrelimChoice[];
}

export interface PrelimQuiz {
  id?: number;
  kind: PrelimQuizKind;
  title: string;
  description: string;
  duration_seconds: number;
  status: QuizStatus;
  updatedAt: string;
  questions: PrelimQuestion[];
  is_active?: boolean;
}

// =========================
// API 응답 타입
// =========================
export interface ApiPrelimChoice {
  id: number;
  choice_text: string;
  order_no: number;
  is_correct: boolean;
}

export interface ApiPrelimQuestion {
  id: number;
  question_text: string;
  image_key?: string | null;
  image_url?: string | null;
  order_no: number;
  points?: number | null;
  is_active: boolean;
  choices: ApiPrelimChoice[];
}

export interface ApiPrelimQuiz {
  id: number;
  contest_id: number;
  quiz_type: ApiQuizType;
  title: string;
  description: string | null;
  duration_seconds?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  questions?: ApiPrelimQuestion[];
}

// =========================
// 저장 요청(payload) 타입
// =========================
export interface SavePrelimChoicePayload {
  id?: number;
  choice_text: string;
  order_no: number;
  is_correct: boolean;
}

export interface SavePrelimQuestionPayload {
  id?: number;
  question_text: string;
  image_key?: string | null;
  image_url?: string | null;
  order_no: number;
  points: number;
  is_active: boolean;
  choices: SavePrelimChoicePayload[];
}

export interface SavePrelimQuizPayload {
  title: string;
  description: string;
  duration_seconds: number;
  is_active: boolean;
  questions: SavePrelimQuestionPayload[];
}

export type PrelimQuizQuestionCreate = Omit<SavePrelimQuestionPayload, "id">;
export type PrelimQuizQuestionUpdate = SavePrelimQuestionPayload;
export type PrelimQuizCreate = Omit<SavePrelimQuizPayload, "questions"> & {
  quiz_type: ApiQuizType;
  questions: PrelimQuizQuestionCreate[];
};
export type PrelimQuizUpdate = SavePrelimQuizPayload;

// =========================
// util
// =========================
export function uiKindToApiType(kind: PrelimQuizKind): ApiQuizType {
  return kind === "AI" ? "AI" : "SPACE";
}

export function apiTypeToUiKind(type: ApiQuizType): PrelimQuizKind {
  return type === "AI" ? "AI" : "AEROSPACE";
}

export function calcQuizStatus(
  quiz: Pick<PrelimQuiz, "title" | "description" | "questions">
): QuizStatus {
  return quiz.title?.trim() &&
    quiz.description?.trim() &&
    quiz.questions.length > 0
    ? "COMPLETED"
    : "DRAFT";
}
export interface PrelimQuizAnalyticsChoice {
  choice_id: number;
  choice_text: string;
  order_no: number;
  is_correct: boolean;
  selected_count: number;
  selected_rate: number;
}

export interface PrelimQuizAnalyticsQuestion {
  question_id: number;
  question_text: string;
  image_url?: string | null;
  order_no: number;
  correct_choice_ids: number[];
  answer_count: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  correct_rate: number;
  choices: PrelimQuizAnalyticsChoice[];
}

export interface PrelimQuizSubmissionAnswer {
  question_id: number;
  order_no: number;
  selected_choice_ids: number[];
  correct_choice_ids: number[];
  is_correct: boolean;
}

export interface PrelimQuizAnalyticsSubmission {
  submission_id: number;
  team_id: number;
  team_name: string;
  user_id: number;
  user_name: string;
  user_email: string;
  status: string;
  score: number | null;
  correct_count: number | null;
  wrong_count: number | null;
  total_count: number;
  duration_seconds: number | null;
  started_at: string | null;
  submitted_at: string | null;
  answers: PrelimQuizSubmissionAnswer[];
}

export interface PrelimQuizAnalytics {
  contest_id: number;
  quiz_id: number;
  quiz_type: ApiQuizType;
  title: string;
  total_questions: number;
  submission_count: number;
  graded_submission_count: number;
  average_score: number | null;
  average_correct_count: number | null;
  average_duration_seconds: number | null;
  questions: PrelimQuizAnalyticsQuestion[];
  submissions: PrelimQuizAnalyticsSubmission[];
}
