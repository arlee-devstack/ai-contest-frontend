"use client";

import { Button, Card, Space, Typography } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useParams, useRouter } from "next/navigation";
import PrelimMyResultReview from "@/components/contest/prelim/PrelimMyResultReview";
import { useContest } from "@/lib/queries/useContest";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useAuth } from "@/lib/useAuth";

const { Title, Text } = Typography;

export default function PrelimMyResultPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const contestId = Number(params.id);
  const { data: contest } = useContest(contestId);
  const phases = useContestPhases(contest);
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Card>
        <Space orientation="vertical" size={12} style={{ width: "100%" }}>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => router.push(`/contests/${contestId}/leaderboard`)}
          >
            리더보드로 돌아가기
          </Button>

          <div>
            <Title level={4} style={{ margin: 0 }}>
              내 예선 제출 결과
            </Title>
            <Text type="secondary">
              내가 선택한 보기와 실제 정답을 문항별로 비교합니다.
            </Text>
          </div>
        </Space>
      </Card>

      <PrelimMyResultReview
        contestId={contestId}
        enabled={isAdmin || phases.prelimResultPublished}
      />
    </Space>
  );
}
