export type QuizType = "AI" | "SPACE";

export const DEFAULT_STUDENT_QUIZ_DURATION_SECONDS = 300;
export const DEFAULT_STUDENT_QUESTION_POINTS = 1;

export type PrelimAccessReason =
  | "ONLY_TEAM_LEADER"
  | "QUIZ_NOT_FOUND"
  | "QUIZ_INACTIVE"
  | "ALREADY_STARTED_OR_SUBMITTED"
  | "ALREADY_SUBMITTED";

export interface StudentPrelimQuizAccess {
  can_access: boolean;
  reason: PrelimAccessReason | null;
  quiz_id: number;
  quiz_type: QuizType;
  title: string;
  description: string | null;
  duration_seconds?: number | null;
}

export interface StudentPrelimQuizChoice {
  id: number;
  choice_text: string;
  order_no: number;
}

export interface StudentPrelimQuizQuestion {
  id: number;
  question_text: string;
  image_url?: string | null;
  order_no: number;
  points: number;
  choices: StudentPrelimQuizChoice[];
}

export interface StudentPrelimQuestionProgress {
  index: number;
  order_no: number;
  answered: boolean;
}

export interface StudentPrelimQuizProgress {
  total_questions: number;
  answered_count: number;
  active_question_index: number;
  current_question: StudentPrelimQuizQuestion | null;
  selected_choice_ids: number[];
  question_progress: StudentPrelimQuestionProgress[];
}

export interface StartPrelimQuizPayload {
  quiz_type: QuizType;
}

export interface StudentPrelimQuizStartResponse
  extends StudentPrelimQuizProgress {
  submission_id: number;
  quiz_id: number;
  quiz_type: QuizType;
  title: string;
  description: string | null;
  started_at: string;
  expires_at: string;
  duration_seconds: number;
}

export type PrelimQuizAccessResponse = StudentPrelimQuizAccess;
export type PrelimQuizStartResponse = StudentPrelimQuizStartResponse;

export interface SavePrelimAnswerPayload {
  choice_ids: number[];
}

export interface SavePrelimAnswerResponse extends StudentPrelimQuizProgress {
  submission_id: number;
  question_id: number;
  choice_id: number | null;
  choice_ids: number[];
  saved: boolean;
}

export interface StudentPrelimQuestionNavigationResponse
  extends StudentPrelimQuizProgress {
  submission_id: number;
}

export type StudentPrelimSubmissionStatus =
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "AUTO_SUBMITTED"
  | "EXPIRED";

export interface StudentPrelimQuizSubmission
  extends StudentPrelimQuizProgress {
  submission_id: number;
  quiz_id: number;
  status: StudentPrelimSubmissionStatus | string;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
}

export interface SubmitPrelimQuizResponse {
  submission_id: number;
  status: "SUBMITTED" | "AUTO_SUBMITTED" | "EXPIRED";
  submitted_at: string;
}
