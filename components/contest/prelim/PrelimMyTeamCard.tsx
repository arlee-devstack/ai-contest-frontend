"use client";

import { Card, Col, Empty, Row, Statistic, Tag, Typography } from "antd";
import type {
  PrelimLeaderboardCategory,
  PrelimMyTeamLeaderboard,
} from "@/lib/api/prelimLeaderboard.client";
import {
  formatDuration,
  formatScore,
  formatSubmittedAt,
} from "./prelimLeaderboard.utils";

const { Text } = Typography;

interface Props {
  myTeam: PrelimMyTeamLeaderboard | null;
}

const categories: PrelimLeaderboardCategory[] = ["AI", "SPACE", "LABELING", "TOTAL"];

export default function PrelimMyTeamCard({ myTeam }: Props) {
  if (!myTeam) {
    return (
      <Card title="내 팀 현황">
        <Empty description="내 팀 리더보드 정보가 없습니다." />
      </Card>
    );
  }

  return (
    <Card
      title="내 팀 현황"
      extra={<Tag color="blue">{myTeam.team_name}</Tag>}
    >
      <Row gutter={[16, 16]}>
        {categories.map((category) => {
          const item = myTeam[category];

          return (
            <Col xs={24} md={12} xl={6} key={category}>
              <Card size="small" title={category}>
                {!item ? (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={`${category} 기록 없음`}
                  />
                ) : (
                  <Row gutter={[12, 12]}>
                    <Col span={12}>
                      <Statistic
                        title="순위"
                        value={item.rank ?? "-"}
                      />
                    </Col>
                    <Col span={12}>
                      <Statistic
                        title="점수"
                        value={formatScore(item.score)}
                      />
                    </Col>
                    <Col span={12}>
                      <Statistic
                        title="정답 수"
                        value={`${item.correct_count} / ${item.total_count}`}
                      />
                    </Col>
                    <Col span={12}>
                      <Statistic
                        title="소요 시간"
                        value={formatDuration(item.duration_seconds)}
                      />
                    </Col>
                    <Col span={24}>
                      <Text type="secondary">
                        제출 시간: {formatSubmittedAt(item.submitted_at)}
                      </Text>
                    </Col>
                  </Row>
                )}
              </Card>
            </Col>
          );
        })}
      </Row>
    </Card>
  );
}