"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Layout,
  Menu,
  Button,
  Avatar,
  Dropdown,
  Space,
  Typography,
  Row,
  Col,
  Divider,
} from "antd";
import type { MenuProps } from "antd";
import { usePathname } from "next/navigation";
import { buildMenuItems, NAV_ITEMS, getSelectedKey } from "@/lib/nav";
import { useAuth } from "@/lib/useAuth";
import {
  UserOutlined,
  LogoutOutlined,
  IdcardOutlined,
} from "@ant-design/icons";

const { Header, Content, Footer } = Layout;
const { Text } = Typography;

const HEADER_H = 72;
const KAIST_LOGO_SRC = "/brand/Kaist_e_RGB.svg?v=2";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const getCurrentNext = () => {
    if (typeof window === "undefined") return pathname || "/";
    return window.location.pathname + window.location.search + window.location.hash;
  };
  const { role, isLoggedIn, me } = useAuth();

  const items = buildMenuItems(role, (href, label) => (
    <Link href={href}>{label}</Link>
  ));

  const visibleNav = NAV_ITEMS.filter((it) => it.allow.includes(role));
  const selectedKey = getSelectedKey(pathname, visibleNav.map((v) => v.key));
  const isAdminPage = pathname.startsWith("/admin");

  const handleLogout = () => {
    const next = encodeURIComponent(window.location.origin + "/");
    window.location.href = `/api/proxy/auth/logout?next=${next}`;
  };

  const menuItems: MenuProps["items"] = [
    {
      key: "mypage",
      icon: <IdcardOutlined />,
      label: <Link href="/mypage">My Page</Link>,
    },
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Logout",
      onClick: handleLogout,
    },
  ];

  const displayName =
    me?.user?.name || me?.user?.username || me?.user?.email || "User";

  if (pathname === "/maintenance") return <>{children}</>;

  return (
    <Layout style={{ minHeight: "100vh", background: "var(--bg-soft)" }}>
      <Header
        style={{
          background: "#fff",
          borderBottom: "1px solid var(--border)",
          padding: "0 24px",
          height: HEADER_H,
          display: "flex",
          alignItems: "center",
          gap: 24,
        }}
      >
        <Link
          href="/"
          style={{ display: "flex", alignItems: "center", height: "100%" }}
        >
          <Image
            src={KAIST_LOGO_SRC}
            alt="KAIST"
            width={108}
            height={60}
            style={{ width: 108, height: "auto", display: "block" }}
          />
        </Link>

        <Menu
          mode="horizontal"
          items={items}
          selectedKeys={selectedKey ? [selectedKey] : []}
          style={{
            flex: 1,
            height: "100%",
            lineHeight: `${HEADER_H}px`,
            borderBottom: "none",
            fontWeight: 700,
            background: "transparent",
          }}
        />

        {isLoggedIn ? (
          <Dropdown
            trigger={["hover"]}
            menu={{ items: menuItems }}
            placement="bottomRight"
            popupRender={(menu) => (
              <div
                style={{
                  background: "#fff",
                  borderRadius: 12,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                  minWidth: 220,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "12px 16px",
                    borderBottom: "1px solid #f0f0f0",
                  }}
                >
                  <Space orientation="vertical" size={0}>
                    <Text strong>{displayName}</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {me?.user?.email}
                    </Text>
                  </Space>
                </div>
                {menu}
              </div>
            )}
          >
            <Avatar
              size={32}
              icon={<UserOutlined />}
              style={{ cursor: "pointer", flexShrink: 0 }}
            />
          </Dropdown>
        ) : (
          <Button
            type="primary"
            style={{ fontWeight: 700, borderRadius: 999 }}
            onClick={() => {
              const next = encodeURIComponent(getCurrentNext());
              window.location.href = "/api/auth/login?next=" + next;
            }}
          >
            로그인
          </Button>
        )}
      </Header>

      <Content style={{ padding: isAdminPage ? 0 : 24 }}>
        <div
          className="page"
          style={
            isAdminPage
              ? {
                  maxWidth: "none",
                  margin: 0,
                  padding: 0,
                }
              : undefined
          }
        >
          {children}
        </div>
      </Content>

      {isAdminPage ? null : (
        <Footer
          style={{
            marginTop: "auto",
            padding: 0,
            background: "#eef2f6",
          }}
        >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "34px 24px",
          }}
        >
          <Row gutter={[24, 24]} justify="space-between">
            <Col xs={24} lg={11}>
              <Space orientation="vertical" size={14}>
                <Space wrap size={[18, 12]} align="center">
                  <Image
                    src={KAIST_LOGO_SRC}
                    alt="KAIST"
                    width={118}
                    height={66}
                    style={{ width: 118, height: "auto" }}
                  />
                  <Image
                    src="/brand/kasi-logo.png"
                    alt="한국천문연구원"
                    width={148}
                    height={59}
                    style={{ width: 148, height: "auto" }}
                  />
                </Space>
                <Text
                  strong
                  style={{
                    borderLeft: "3px solid var(--kaist-blue-600)",
                    paddingLeft: 10,
                    color: "#1f2937",
                  }}
                >
                  AI Contest Platform
                </Text>
                <Text style={{ color: "#64748b" }}>
                  경진대회 운영과 참가를 위한 통합 플랫폼입니다.
                </Text>
              </Space>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Text
                strong
                style={{ display: "block", marginBottom: 12, color: "#1f2937" }}
              >
                바로가기
              </Text>
              <Link href="/contests" style={{ color: "#334155" }}>
                경진대회
              </Link>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Text
                strong
                style={{ display: "block", marginBottom: 12, color: "#1f2937" }}
              >
                운영 안내
              </Text>
              <Text style={{ color: "#64748b" }}>
                참가 신청, 예선, 제출 현황은 대회 상세 화면에서 확인할 수
                있습니다.
              </Text>
            </Col>
          </Row>

          <Divider style={{ borderColor: "#d8dee6" }} />
          <Text style={{ color: "#64748b" }}>
            © 2026 DevStack. All rights reserved.
          </Text>
        </div>
        </Footer>
      )}
    </Layout>
  );
}
