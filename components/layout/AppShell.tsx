"use client";

import Link from "next/link";
import { Layout, Menu, Button, Avatar } from "antd";
import { usePathname } from "next/navigation";
import { buildMenuItems, NAV_ITEMS, getSelectedKey } from "@/lib/nav";
import { useAuth } from "@/lib/useAuth";
import { UserOutlined } from '@ant-design/icons';

const { Header, Content } = Layout;
const HEADER_H = 72;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role, isLoggedIn } = useAuth();

  const items = buildMenuItems(role, (href, label) => (
    <Link href={href}>{label}</Link>
  ));

  const visibleNav = NAV_ITEMS.filter((it) => it.allow.includes(role));
  const menuItems = visibleNav.map((it) => ({
    key: it.key,
    label: <Link href={it.href}>{it.label}</Link>,
  }));

  const selectedKey = getSelectedKey(pathname, visibleNav.map((v) => v.key));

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
        {/* Logo */}
        <Link href="/" style={{ display: "flex", alignItems: "center", height: "100%" }}>
          <img src="/brand/kaist-logo.svg" alt="KAIST" style={{ height: 32, display: "block" }} />
        </Link>

        {/* Menu (role 기반) */}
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

        {/* Right */}
        {isLoggedIn ? (
          <Avatar size={32} icon={<UserOutlined />} />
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