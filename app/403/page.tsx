import ErrorState from "@/components/errors/ErrorState";

export default function ForbiddenPage() {
  return (
    <ErrorState
      status="403"
      title="접근 권한이 없습니다"
      description="현재 계정 권한으로는 이 페이지에 접근할 수 없어요."
      primaryHref="/"
      primaryLabel="홈으로 이동"
      secondaryHref="/contests"
      secondaryLabel="대회 목록"
    />
  );
}
