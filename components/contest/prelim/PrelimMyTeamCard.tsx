"use client";

import { Card, Col, Empty, Row, Statistic, Tag } from "antd";
import type {
  PrelimLeaderboardCategory,
  PrelimMyTeamLeaderboard,
} from "@/lib/api/prelimLeaderboard.client";
import { formatScore } from "./prelimLeaderboard.utils";

interface Props {
  myTeam: PrelimMyTeamLeaderboard | null;
  hasPreliminaryLabeling: boolean;
}

const baseCategories: PrelimLeaderboardCategory[] = ["AI", "SPACE", "TOTAL"];
const labelingCategories: PrelimLeaderboardCategory[] = ["AI", "SPACE", "LABELING", "TOTAL"];

function categoryLabel(category: PrelimLeaderboardCategory) {
  if (category === "AI") return "AI";
  if (category === "SPACE") return "SPACE";
  if (category === "LABELING") return "LABELING";
  return "TOTAL";
}
export default function PrelimMyTeamCard({ myTeam, hasPreliminaryLabeling }: Props) {
  const categories = hasPreliminaryLabeling ? labelingCategories : baseCategories;

  const colSpan = hasPreliminaryLabeling ? 6 : 8;

  if (!myTeam) {
    return (
      <Card title="내 팀 현황">
        <Empty description="내 팀 리더보드 정보가 없습니다." />
      </Card>
    );
  }

  return (
    <Card title="내 팀 현황" extra={<Tag color="blue">{myTeam.team_name}</Tag>}>
      <Row gutter={[12, 12]}>
        {categories.map((category) => {
          const item = myTeam[category];

          return (
            <Col
              xs={24}
              sm={12}
              md={colSpan}
              xl={colSpan}
              key={category}
            >
              <Card
                size="small"
                title={categoryLabel(category)}
                styles={{ body: { padding: 14 } }}
              >
                {!item ? (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={`${categoryLabel(category)} 기록 없음`}
                  />
                ) : (
                  <Row gutter={12} align="top">
                    <Col span={10}>
                      <Statistic
                        title="순위"
                        value={item.rank || "-"}
                        valueStyle={{ fontSize: 22 }}
                      />
                    </Col>
                    <Col span={14}>
                      <Statistic
                        title="점수"
                        value={formatScore(item.score)}
                        valueStyle={{ fontSize: 22 }}
                      />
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
