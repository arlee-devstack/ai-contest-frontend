"use client";

import {
  Layout,
  Card,
  Row,
  Col,
  Typography,
  Space,
  Menu,
  Skeleton,
} from "antd";
import type { MenuProps } from "antd";
import {
  ClockCircleOutlined,
  TrophyOutlined,
  OrderedListOutlined,
  BarChartOutlined,
  FormOutlined,
} from "@ant-design/icons";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useContest } from "@/lib/queries/useContest";
import { useEffect, useMemo, useState } from "react";

const { Content } = Layout;
const { Title, Text, Paragraph } = Typography;

function calcDday(endAt?: string) {
  if (!endAt) return { label: "D-day", value: "-" };
  const end = new Date(endAt).getTime();
  const now = Date.now();
  const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
  if (diff > 0) return { label: "D-day", value: `D-${diff}` };
  if (diff === 0) return { label: "D-day", value: "D-0" };
  return { label: "D-day", value: `D+${Math.abs(diff)}` };
}

type ParticipationMe = {
  contest_id: number;
  user_id: number;
  participating: boolean;
  team_id: number | null;
  member_type: "LEADER" | "MEMBER";
  role: string;
};

export default function ContestShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();

  const rawId = (params as any)?.id;
  const id = Number.parseInt(Array.isArray(rawId) ? rawId[0] : (rawId ?? ""), 10);
  const hasValidId = Number.isFinite(id);

  const { data, isLoading } = useContest(id);

  // ✅ 참여 여부 state
  const [pLoading, setPLoading] = useState(true);
  const [participated, setParticipated] = useState(false);

  useEffect(() => {
    if (!hasValidId) return;

    let alive = true;
    (async () => {
      try {
        setPLoading(true);
        const res = await fetch(`/api/proxy/contests/${id}/me/participation`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!alive) return;

        if (!res.ok) {
          // ✅ 로그인 안 했거나(401) 아직 참여 안했거나(404) 등은 false 처리
          setParticipated(false);
          return;
        }

        const json: ParticipationMe = await res.json();
        setParticipated(json.participating === true);
      } catch {
        if (alive) setParticipated(false);
      } finally {
        if (alive) setPLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [id, hasValidId]);

  // ✅ selectedKey: apply 포함
  const selectedKey =
    pathname.includes("/apply") ? "apply" :
      pathname.includes("/final") ? "final" :
        pathname.includes("/leaderboard") ? "leaderboard" :
          "prelim";

  // ✅ 메뉴 구성: 참여 전이면 apply만
  const menuItems: MenuProps["items"] = useMemo(() => {
    const applyItem = { key: "apply", icon: <FormOutlined />, label: "참가 신청" };

    if (pLoading) return [applyItem]; 

    if (!participated) return [applyItem];

    return [
      { key: "prelim", icon: <OrderedListOutlined />, label: "예선" },
      { key: "final", icon: <TrophyOutlined />, label: "본선" },
      { key: "leaderboard", icon: <BarChartOutlined />, label: "리더보드" },
    ];
  }, [participated, pLoading]);

  const dday = calcDday(data?.endAt);

  if (!hasValidId) {
    return (
      <Content style={{ padding: 24 }}>
        <Card><Skeleton active /></Card>
      </Content>
    );
  }

  return (
    <Content style={{ padding: 24 }}>
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        {/* ✅ 상단 참가신청 버튼 제거 */}
        <Card>
          {isLoading ? (
            <Skeleton active title paragraph={false} />
          ) : (
            <Row justify="space-between" align="middle">
              <Space>
                <ClockCircleOutlined />
                <Text strong>{dday.label}</Text>
                <Text type="secondary">{dday.value}</Text>
              </Space>

              <Title level={3} style={{ margin: 0 }}>
                {data?.bannerText ?? data?.title ?? "Banner"}
              </Title>

              <div /> {/* 오른쪽 정렬 균형용 */}
            </Row>
          )}
        </Card>

        <Card>
          {isLoading ? (
            <Skeleton active title={false} paragraph={{ rows: 2 }} />
          ) : (
            <>
              <Title level={4} style={{ marginTop: 0, marginBottom: 8 }}>
                설명
              </Title>
              <Paragraph style={{ marginBottom: 0 }} type="secondary">
                {data?.description ?? "여기에 대회/예선 소개 텍스트가 들어갑니다."}
              </Paragraph>
            </>
          )}
        </Card>

        <Row gutter={16} align="stretch">
          <Col xs={24} md={6} lg={5}>
            <Card style={{ height: "100%" }}>
              <Menu
                mode="inline"
                selectedKeys={[selectedKey]}
                items={menuItems}
                onClick={(e) => {
                  const key = e.key;
                  if (key === "apply") router.push(`/contests/${id}/apply`);
                  if (key === "prelim") router.push(`/contests/${id}/prelim?tab=quiz`);
                  if (key === "final") router.push(`/contests/${id}/final`);
                  if (key === "leaderboard") router.push(`/contests/${id}/leaderboard`);
                }}
              />
            </Card>
          </Col>

          <Col xs={24} md={18} lg={19}>
            {/* ✅ 참여 안 했는데 prelim/final로 직접 들어오면 apply로 보내고 싶으면
                여기서 pathname 체크해서 redirect 처리해도 됨(아래 참고) */}
            {children}
          </Col>
        </Row>
      </Space>
    </Content>
  );
}