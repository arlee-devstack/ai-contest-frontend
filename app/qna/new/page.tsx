import ErrorState from "@/components/errors/ErrorState";

export default function QnaCreatePage() {
  return (
    <ErrorState
      status="404"
      title="대회별 QnA를 이용해 주세요"
      description="QnA는 이제 각 경진대회 안에서만 작성할 수 있습니다."
      primaryHref="/contests"
      primaryLabel="대회 목록"
    />
  );
}
