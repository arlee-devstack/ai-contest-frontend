import { getAdminPrelimQuizServer } from "@/lib/api/prelim.server";
import PrelimQuizPanel from "@/components/admin/prelim/PrelimQuizPanel";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminContestPrelimQuizzesPage({ params }: PageProps) {
  const { id } = await params;
  const contestId = Number(id);

  const res = await getAdminPrelimQuizServer(contestId);

  if (!res.ok) {
    return <div>예선 퀴즈 정보를 불러오지 못했습니다.</div>;
  }

  return (
    <PrelimQuizPanel
      contestId={contestId}
    />
  );
}