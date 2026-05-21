export type PrelimQuizKind = "AI" | "AEROSPACE";
export type ApiQuizType = "AI" | "SPACE";

export type QuizStatus = "DRAFT" | "COMPLETED";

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
  is_active?: boolean;
  choices: PrelimChoice[];
}

export interface PrelimQuiz {
  id?: number;
  kind: PrelimQuizKind;
  title: string;
  description: string;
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
  is_active: boolean;
  choices: ApiPrelimChoice[];
}

export interface ApiPrelimQuiz {
  id: number;
  contest_id: number;
  quiz_type: ApiQuizType;
  title: string;
  description: string | null;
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
  is_active: boolean;
  choices: SavePrelimChoicePayload[];
}

export interface SavePrelimQuizPayload {
  title: string;
  description: string;
  is_active: boolean;
  questions: SavePrelimQuestionPayload[];
}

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