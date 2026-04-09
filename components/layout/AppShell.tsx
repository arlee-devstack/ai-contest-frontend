"use client";

import Link from "next/link";
import { Layout, Menu, Button, Avatar, Dropdown, Space, Typography } from "antd";
import type { MenuProps } from "antd";
import { usePathname } from "next/navigation";
import { buildMenuItems, NAV_ITEMS, getSelectedKey } from "@/lib/nav";
import { useAuth } from "@/lib/useAuth";
import {
  UserOutlined,
  LogoutOutlined,
  IdcardOutlined,
} from "@ant-design/icons";

const { Header, Content } = Layout;
const { Text } = Typography;

const HEADER_H = 72;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role, isLoggedIn, me } = useAuth();

  const items = buildMenuItems(role, (href, label) => (
    <Link href={href}>{label}</Link>
  ));

  const visibleNav = NAV_ITEMS.filter((it) => it.allow.includes(role));
  const selectedKey = getSelectedKey(pathname, visibleNav.map((v) => v.key));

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
          <img
            src="/brand/kaist-logo.svg"
            alt="KAIST"
            style={{ height: 32, display: "block" }}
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
            dropdownRender={(menu) => (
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
                  <Space direction="vertical" size={0}>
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
              window.location.href = "/api/auth/login";
            }}
          >
            로그인
          </Button>
        )}
      </Header>

      <Content style={{ padding: 24 }}>
        <div className="page">{children}</div>
      </Content>
    </Layout>
  );
}