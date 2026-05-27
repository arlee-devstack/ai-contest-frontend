import ErrorState from "@/components/errors/ErrorState";

type LoginRequiredPageProps = {
  searchParams: Promise<{
    next?: string;
  }>;
};

function getSafeNext(next?: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  if (next.startsWith("/login-required")) {
    try {
      const nestedNext = new URL(next, "http://local").searchParams.get("next");
      return getSafeNext(nestedNext ?? undefined);
    } catch {
      return "/";
    }
  }
  return next;
}

export default async function LoginRequiredPage({
  searchParams,
}: LoginRequiredPageProps) {
  const { next } = await searchParams;
  const safeNext = getSafeNext(next);

  return (
    <ErrorState
      status="403"
      title="로그인이 필요한 페이지입니다"
      description="이 페이지에 접근하려면 로그인이 필요합니다. 로그인 하시겠습니까?"
      primaryHref={`/api/auth/login?next=${encodeURIComponent(safeNext)}`}
      primaryLabel="로그인하기"
      secondaryHref="/"
      secondaryLabel="홈으로 이동"
    />
  );
}
