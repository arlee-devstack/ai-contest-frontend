"use client";

import {
  Button,
  Card,
  Col,
  List,
  Row,
  Space,
  Tag,
  Typography,
} from "antd";
import {
  TrophyOutlined,
  NotificationOutlined,
  FormOutlined,
  BarChartOutlined,
  ArrowRightOutlined,
} from "@ant-design/icons";

const { Title, Paragraph, Text, Link } = Typography;

const contestData = [
  {
    id: 1,
    title: "항공우주 AI 경진대회",
    status: "진행중",
    period: "2026.04.01 ~ 2026.05.10",
    dday: "D-12",
  },
  {
    id: 2,
    title: "위성 영상 분석 챌린지",
    status: "접수중",
    period: "2026.04.05 ~ 2026.05.20",
    dday: "D-22",
  },
  {
    id: 3,
    title: "우주 데이터 예측 대회",
    status: "예정",
    period: "2026.05.01 ~ 2026.06.15",
    dday: "OPEN SOON",
  },
];

const noticeData = [
  {
    id: 1,
    title: "[공지] 2026 항공우주 AI 경진대회 일정 안내",
    date: "2026-04-01",
    important: true,
  },
  {
    id: 2,
    title: "[안내] 예선 퀴즈 응시 방법",
    date: "2026-04-02",
    important: false,
  },
  {
    id: 3,
    title: "[공지] 제출 파일 형식 안내",
    date: "2026-04-03",
    important: false,
  },
  {
    id: 4,
    title: "[점검] 시스템 점검 일정 안내",
    date: "2026-04-04",
    important: true,
  },
];

const quickMenus = [
  {
    key: "contest",
    title: "경진대회",
    description: "현재 진행중인 대회와 상세 정보를 확인합니다.",
    icon: <TrophyOutlined style={{ fontSize: 24 }} />,
  },
  {
    key: "notice",
    title: "공지사항",
    description: "중요 공지와 운영 안내를 빠르게 확인합니다.",
    icon: <NotificationOutlined style={{ fontSize: 24 }} />,
  },
  {
    key: "apply",
    title: "참가 신청",
    description: "관심 있는 대회에 참가 신청을 진행합니다.",
    icon: <FormOutlined style={{ fontSize: 24 }} />,
  },
  {
    key: "leaderboard",
    title: "리더보드",
    description: "대회별 순위와 제출 결과를 확인합니다.",
    icon: <BarChartOutlined style={{ fontSize: 24 }} />,
  },
];

export default function HomePage() {
  return (
    <div
      style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "32px 24px 64px",
      }}
    >
      {/* Hero Banner */}
      <Card
        variant="borderless"
        style={{
          marginBottom: 24,
          borderRadius: 20,
          background: "linear-gradient(135deg, #f0f5ff 0%, #ffffff 100%)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
        }}
      >
        <Row gutter={[24, 24]} align="middle" justify="space-between">
          <Col xs={24} md={16}>
            <Space direction="vertical" size={12}>
              <Tag color="blue" style={{ width: "fit-content" }}>
                KAIST AI Competition Platform
              </Tag>

              <Title level={2} style={{ margin: 0 }}>
                AI 경진대회 플랫폼
              </Title>

              <Paragraph
                style={{
                  margin: 0,
                  fontSize: 16,
                  color: "#555",
                  maxWidth: 720,
                }}
              >
                참가 신청, 공지 확인, 예선 진행, 제출 및 리더보드 확인까지
                한 곳에서 관리할 수 있는 경진대회 플랫폼입니다.
              </Paragraph>

              <Space wrap>
                <Button type="primary" size="large">
                  진행중인 대회 보기
                </Button>
                <Button size="large">공지사항 보기</Button>
              </Space>
            </Space>
          </Col>

          <Col xs={24} md={8}>
            <Card
              size="small"
              style={{
                borderRadius: 16,
                background: "#fff",
              }}
            >
              <Space direction="vertical" size={8} style={{ width: "100%" }}>
                <Text strong>현재 진행 현황</Text>
                <Text>진행중인 대회: 2</Text>
                <Text>예정된 대회: 1</Text>
                <Text>중요 공지: 2</Text>
              </Space>
            </Card>
          </Col>
        </Row>
      </Card>

      {/* Quick Menu */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {quickMenus.map((menu) => (
          <Col xs={24} sm={12} lg={6} key={menu.key}>
            <Card
              hoverable
              style={{
                height: "100%",
                borderRadius: 16,
              }}
              bodyStyle={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <Space direction="vertical" size={12}>
                <div>{menu.icon}</div>
                <Title level={5} style={{ margin: 0 }}>
                  {menu.title}
                </Title>
                <Paragraph
                  style={{
                    margin: 0,
                    color: "#666",
                    minHeight: 44,
                  }}
                >
                  {menu.description}
                </Paragraph>
              </Space>

              <Button type="link" style={{ padding: 0 }}>
                바로가기 <ArrowRightOutlined />
              </Button>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Bottom Sections */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="진행중인 경진대회"
            extra={<Link href="/contests">전체보기</Link>}
            style={{ borderRadius: 16 }}
          >
            <List
              itemLayout="vertical"
              dataSource={contestData}
              renderItem={(item) => (
                <List.Item key={item.id}>
                  <Space
                    direction="vertical"
                    size={6}
                    style={{ width: "100%" }}
                  >
                    <Space wrap>
                      <Text strong style={{ fontSize: 16 }}>
                        {item.title}
                      </Text>
                      <Tag color={item.status === "진행중" ? "green" : item.status === "접수중" ? "blue" : "default"}>
                        {item.status}
                      </Tag>
                    </Space>

                    <Text type="secondary">{item.period}</Text>

                    <Text>
                      남은 기간: <Text strong>{item.dday}</Text>
                    </Text>

                    <div>
                      <Button type="link" style={{ padding: 0 }}>
                        상세보기
                      </Button>
                    </div>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title="공지사항"
            extra={<Link href="/notices">전체보기</Link>}
            style={{ borderRadius: 16 }}
          >
            <List
              dataSource={noticeData}
              renderItem={(item) => (
                <List.Item key={item.id}>
                  <Row
                    justify="space-between"
                    align="middle"
                    style={{ width: "100%" }}
                    gutter={12}
                  >
                    <Col flex="auto">
                      <Space wrap>
                        {item.important && <Tag color="red">중요</Tag>}
                        <Text>{item.title}</Text>
                      </Space>
                    </Col>
                    <Col>
                      <Text type="secondary">{item.date}</Text>
                    </Col>
                  </Row>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}