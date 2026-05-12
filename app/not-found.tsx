import ErrorState from "@/components/errors/ErrorState";

export default function NotFound() {
  return (
    <ErrorState
      status="404"
      title="페이지를 찾을 수 없습니다"
      description="요청하신 페이지가 존재하지 않거나 이동되었어요."
      primaryHref="/"
      primaryLabel="홈으로 이동"
      secondaryHref="/contests"
      secondaryLabel="대회 목록"
    />
  );
}
