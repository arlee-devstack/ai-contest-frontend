"use client";

import ErrorState from "@/components/errors/ErrorState";
import { getApiErrorMessage } from "@/lib/api/errors";

type Props = {
  error?: unknown;
  title?: string;
  description?: string;
  primaryHref: string;
  primaryLabel?: string;
};

export default function PeriodBlockedState({
  error,
  title = "현재 이용 가능한 기간이 아닙니다",
  description,
  primaryHref,
  primaryLabel = "대회 개요",
}: Props) {
  return (
    <ErrorState
      status="403"
      title={title}
      description={
        description ??
        getApiErrorMessage(error, "아직 공개 기간이 아니거나 이용 기간이 종료되었습니다.")
      }
      primaryHref={primaryHref}
      primaryLabel={primaryLabel}
    />
  );
}
