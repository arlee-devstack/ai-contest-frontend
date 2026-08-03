"use client";

import { useEffect } from "react";
import { Card, Spin } from "antd";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ErrorState from "@/components/errors/ErrorState";
import { useParticipation } from "@/lib/queries/useParticipation";
import { useAuth } from "@/lib/useAuth";
import type { Role } from "@/types/auth";

function LoadingState() {
  return (
    <Card>
      <div style={{ minHeight: 180, display: "grid", placeItems: "center" }}>
        <Spin size="large" />
      </div>
    </Card>
  );
}

function LoginRequiredState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams.toString();
    const next = query ? `${pathname}?${query}` : pathname;
    router.replace(`/login-required?next=${encodeURIComponent(next)}`);
  }, [pathname, router, searchParams]);

  return <LoadingState />;
}

function ForbiddenState({ description }: { description?: string }) {
  return (
    <ErrorState
      status="403"
      title="접근 권한이 없습니다"
      description={description ?? "현재 계정 권한으로는 이 페이지에 접근할 수 없어요."}
      primaryHref="/"
      primaryLabel="홈으로 이동"
      secondaryHref="/contests"
      secondaryLabel="대회 목록"
    />
  );
}

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: Role[];
  children: React.ReactNode;
}) {
  const { role, isLoggedIn, isLoading } = useAuth();

  if (isLoading) return <LoadingState />;
  if (!isLoggedIn) return <LoginRequiredState />;
  if (!allowedRoles.includes(role)) return <ForbiddenState />;

  return <>{children}</>;
}

export function LoginRequired({ children }: { children: React.ReactNode }) {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) return <LoadingState />;
  if (!isLoggedIn) return <LoginRequiredState />;

  return <>{children}</>;
}

export function ContestRouteGuard({
  contestId,
  pathname,
  children,
}: {
  contestId: number;
  pathname: string;
  children: React.ReactNode;
}) {
  const { role, isLoggedIn, isLoading: authLoading } = useAuth();
  const isAdmin = role === "ADMIN";
  const isOverviewPage = pathname === `/contests/${contestId}`;
  const isPrelimPage = pathname.includes("/prelim");
  const isPrelimQuizPage = pathname.includes("/prelim/quiz");
  const isFinalPage = pathname.includes("/final");
  const isLeaderboardPage = pathname.includes("/leaderboard");
  const isQnaPage = pathname.includes("/qna");
  // 개요 탭만 비로그인 접근을 허용하고, 나머지 탭(공지사항/QnA/리더보드/예선/본선)은 로그인을 유도한다.
  const needsLogin = !isOverviewPage;
  const needsParticipation =
    isPrelimPage || isFinalPage || isLeaderboardPage || isQnaPage;

  const {
    data: participation,
    isLoading: participationLoading,
    isError: participationError,
  } = useParticipation(
    needsParticipation && !isAdmin && isLoggedIn ? contestId : undefined
  );

  if (authLoading) return <LoadingState />;
  if (needsLogin && !isLoggedIn) return <LoginRequiredState />;
  if (isAdmin || !needsParticipation) return <>{children}</>;
  if (participationLoading) return <LoadingState />;

  if (participationError || !participation?.participating) {
    return (
      <ForbiddenState description="이 대회에 참가 신청한 사용자만 접근할 수 있어요." />
    );
  }

  if (isPrelimQuizPage && participation.member_type !== "LEADER") {
    return (
      <ForbiddenState description="예선 퀴즈는 팀장 계정으로만 진행할 수 있어요." />
    );
  }

  if (isFinalPage && participation.role !== "FINALIST") {
    return (
      <ForbiddenState description="본선 진출자로 등록된 참가자만 접근할 수 있어요." />
    );
  }

  return <>{children}</>;
}
