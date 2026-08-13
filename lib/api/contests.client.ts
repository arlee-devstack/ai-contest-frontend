import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type ContestStatus = "UPCOMING" | "ONGOING" | "ENDED" | "INACTIVE";
export type DescriptionFormat = "markdown" | "html";

type ContestDetailApi = {
  id: number;
  slug: string;
  title: string;
  poster_url?: string | null;
  summary: string | null;
  description: string | null;
  description_format: DescriptionFormat;
  opened_at: string | null;
  registration_deadline_at: string | null;
  has_preliminary: boolean;
  has_preliminary_labeling: boolean;
  preliminary_start_at: string | null;
  preliminary_end_at: string | null;
  preliminary_result_at: string | null;
  preliminary_rules: string | null;
  preliminary_labeling_url: string | null;
  final_start_at: string | null;
  final_end_at: string | null;
  final_result_at: string | null;
  final_rules: string | null;
  uses_kubeflow: boolean;
  kubeflow_sample_file_url: string | null;
  kubeflow_sample_filename: string | null;
  start_at: string | null;
  end_at: string | null;
  is_active: boolean;
  higher_is_better: boolean;
  submission_limit_count: number;
  submission_limit_reset_time: string;
  terms_title: string | null;
  terms_content: string | null;
  terms_version: string;
  status: ContestStatus | null;
  created_at: string;
};

type ContestItemApi = {
  id: number;
  slug: string;
  title: string;
  poster_url?: string | null;
  summary: string | null;
  description: string | null;
  description_format: DescriptionFormat;
  opened_at: string | null;
  registration_deadline_at: string | null;
  has_preliminary: boolean;
  has_preliminary_labeling: boolean;
  preliminary_start_at: string | null;
  preliminary_end_at: string | null;
  preliminary_result_at: string | null;
  preliminary_rules: string | null;
  preliminary_labeling_url: string | null;
  final_start_at: string | null;
  final_end_at: string | null;
  final_result_at: string | null;
  final_rules: string | null;
  uses_kubeflow: boolean;
  kubeflow_sample_file_url: string | null;
  kubeflow_sample_filename: string | null;
  start_at: string | null;
  end_at: string | null;
  is_active: boolean;
  submission_limit_count: number;
  submission_limit_reset_time: string;
  terms_title: string | null;
  terms_content: string | null;
  terms_version: string;
  status: ContestStatus | null;
  created_at: string;
};

export type ContestDetail = {
  id: number;
  slug: string;
  title: string;
  posterUrl?: string | null;
  summary?: string;
  description?: string;
  descriptionFormat: DescriptionFormat;
  openedAt?: string;
  registrationDeadlineAt?: string;
  hasPreliminary: boolean;
  hasPreliminaryLabeling: boolean;
  preliminaryStartAt?: string;
  preliminaryEndAt?: string;
  preliminaryResultAt?: string;
  preliminaryRules?: string;
  preliminaryLabelingUrl?: string;
  finalStartAt?: string;
  finalEndAt?: string;
  finalResultAt?: string;
  finalRules?: string;
  usesKubeflow: boolean;
  kubeflowSampleFileUrl?: string;
  kubeflowSampleFilename?: string;
  startAt?: string;
  endAt?: string;
  isActive: boolean;
  higherIsBetter: boolean;
  submissionLimitCount: number;
  submissionLimitResetTime: string;
  termsTitle?: string;
  termsContent?: string;
  termsVersion: string;
  status?: ContestStatus | null;
  createdAt: string;
  bannerText?: string;
};

export type ContestItem = {
  id: number;
  slug: string;
  title: string;
  posterUrl?: string | null;
  summary?: string;
  description?: string;
  descriptionFormat: DescriptionFormat;
  openedAt?: string;
  registrationDeadlineAt?: string;
  hasPreliminary: boolean;
  hasPreliminaryLabeling: boolean;
  preliminaryStartAt?: string;
  preliminaryEndAt?: string;
  preliminaryResultAt?: string;
  preliminaryRules?: string;
  preliminaryLabelingUrl?: string;
  finalStartAt?: string;
  finalEndAt?: string;
  finalResultAt?: string;
  finalRules?: string;
  usesKubeflow: boolean;
  kubeflowSampleFileUrl?: string;
  kubeflowSampleFilename?: string;
  startAt?: string;
  endAt?: string;
  isActive: boolean;
  submissionLimitCount: number;
  submissionLimitResetTime: string;
  termsTitle?: string;
  termsContent?: string;
  termsVersion: string;
  status?: ContestStatus | null;
  createdAt: string;
  shortDescription?: string;
};


export type ContestTerms = {
  contest_id: number;
  title: string | null;
  content: string | null;
  version: string;
  required: boolean;
  agreed: boolean;
  agreed_at: string | null;
};

export type ContestTermsConsent = {
  contest_id: number;
  user_id: number;
  terms_version: string;
  agreed_at: string;
};

function mapContestDetail(api: ContestDetailApi): ContestDetail {
  return {
    id: api.id,
    slug: api.slug,
    title: api.title,
    posterUrl: api.poster_url ?? null,
    summary: api.summary ?? undefined,
    description: api.description ?? undefined,
    descriptionFormat: api.description_format ?? "markdown",
    openedAt: api.opened_at ?? undefined,
    registrationDeadlineAt: api.registration_deadline_at ?? undefined,
    hasPreliminary: api.has_preliminary,
    hasPreliminaryLabeling: api.has_preliminary_labeling,
    preliminaryStartAt: api.preliminary_start_at ?? undefined,
    preliminaryEndAt: api.preliminary_end_at ?? undefined,
    preliminaryResultAt: api.preliminary_result_at ?? undefined,
    preliminaryRules: api.preliminary_rules ?? undefined,
    preliminaryLabelingUrl: api.preliminary_labeling_url ?? undefined,
    finalStartAt: api.final_start_at ?? undefined,
    finalEndAt: api.final_end_at ?? undefined,
    finalResultAt: api.final_result_at ?? undefined,
    finalRules: api.final_rules ?? undefined,
    usesKubeflow: api.uses_kubeflow ?? false,
    kubeflowSampleFileUrl: api.kubeflow_sample_file_url ?? undefined,
    kubeflowSampleFilename: api.kubeflow_sample_filename ?? undefined,
    startAt: api.start_at ?? undefined,
    endAt: api.end_at ?? undefined,
    isActive: api.is_active,
    higherIsBetter: api.higher_is_better,
    submissionLimitCount: api.submission_limit_count,
    submissionLimitResetTime: api.submission_limit_reset_time,
    termsTitle: api.terms_title ?? undefined,
    termsContent: api.terms_content ?? undefined,
    termsVersion: api.terms_version,
    status: api.status,
    createdAt: api.created_at,
    bannerText: api.title,
  };
}

function mapContestItem(api: ContestItemApi): ContestItem {
  return {
    id: api.id,
    slug: api.slug,
    title: api.title,
    posterUrl: api.poster_url ?? null,
    summary: api.summary ?? undefined,
    description: api.description ?? undefined,
    descriptionFormat: api.description_format ?? "markdown",
    openedAt: api.opened_at ?? undefined,
    registrationDeadlineAt: api.registration_deadline_at ?? undefined,
    hasPreliminary: api.has_preliminary,
    hasPreliminaryLabeling: api.has_preliminary_labeling,
    preliminaryStartAt: api.preliminary_start_at ?? undefined,
    preliminaryEndAt: api.preliminary_end_at ?? undefined,
    preliminaryResultAt: api.preliminary_result_at ?? undefined,
    preliminaryRules: api.preliminary_rules ?? undefined,
    preliminaryLabelingUrl: api.preliminary_labeling_url ?? undefined,
    finalStartAt: api.final_start_at ?? undefined,
    finalEndAt: api.final_end_at ?? undefined,
    finalResultAt: api.final_result_at ?? undefined,
    finalRules: api.final_rules ?? undefined,
    usesKubeflow: api.uses_kubeflow ?? false,
    kubeflowSampleFileUrl: api.kubeflow_sample_file_url ?? undefined,
    kubeflowSampleFilename: api.kubeflow_sample_filename ?? undefined,
    startAt: api.start_at ?? undefined,
    endAt: api.end_at ?? undefined,
    isActive: api.is_active,
    submissionLimitCount: api.submission_limit_count,
    submissionLimitResetTime: api.submission_limit_reset_time,
    termsTitle: api.terms_title ?? undefined,
    termsContent: api.terms_content ?? undefined,
    termsVersion: api.terms_version,
    status: api.status,
    createdAt: api.created_at,
    shortDescription: api.summary ?? api.description ?? undefined,
  };
}

export async function getContest(id: number): Promise<ContestDetail> {
  const res = await apiFetchClient<ContestDetailApi>(`/api/proxy/contests/${id}`);
  return mapContestDetail(res);
}

export async function listContests(): Promise<ContestItem[]> {
  const res = await apiFetchClient<ContestItemApi[]>("/api/proxy/contests");
  return res.map(mapContestItem);
}


export async function getContestTerms(contestId: number): Promise<ContestTerms> {
  return apiFetchClient<ContestTerms>(`/api/proxy/contests/${contestId}/terms`);
}

export async function getMyContestTermsConsent(contestId: number): Promise<ContestTerms> {
  return apiFetchClient<ContestTerms>(`/api/proxy/contests/${contestId}/me/terms-consent`);
}

export async function agreeContestTerms(contestId: number): Promise<ContestTermsConsent> {
  return apiFetchClient<ContestTermsConsent>(
    `/api/proxy/contests/${contestId}/terms-consent`,
    {
      method: "POST",
      body: JSON.stringify({ agreed: true }),
    }
  );
}
