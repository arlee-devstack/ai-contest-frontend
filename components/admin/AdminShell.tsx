"use client";

import { Layout, Menu, Typography } from "antd";
import {
  MessageOutlined,
  NotificationOutlined,
  TrophyOutlined,
  ToolOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";

const { Sider, Content } = Layout;
const ADMIN_HEADER_HEIGHT = 72;

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const items = [
    {
      key: "/admin/contests",
      icon: <TrophyOutlined />,
      label: <Link href="/admin/contests">대회관리</Link>,
    },
    {
      key: "/admin/notices",
      icon: <NotificationOutlined />,
      label: <Link href="/admin/notices">공지사항 관리</Link>,
    },
    {
      key: "/admin/qna",
      icon: <MessageOutlined />,
      label: <Link href="/admin/qna">QnA 관리</Link>,
    },
    {
      key: "/admin/maintenance",
      icon: <ToolOutlined />,
      label: <Link href="/admin/maintenance">시스템 점검</Link>,
    },
  ];

  const selectedKey =
    [...items]
      .sort((a, b) => b.key.length - a.key.length)
      .find((item) => pathname === item.key || pathname.startsWith(`${item.key}/`))
      ?.key ?? "";

  return (
    <Layout
      style={{
        minHeight: `calc(100vh - ${ADMIN_HEADER_HEIGHT}px)`,
        background: "#f3f6fa",
      }}
    >
      <Sider
        width={300}
        theme="light"
        style={{
          borderRight: "1px solid #eef2f6",
          boxShadow: "8px 0 24px rgba(15, 23, 42, 0.03)",
        }}
      >
        <div style={{ padding: "36px 28px 18px" }}>
          <Typography.Title
            level={5}
            style={{
              margin: 0,
              color: "#8c8c8c",
              fontWeight: 700,
            }}
          >
            관리자 메뉴
          </Typography.Title>
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={items}
          style={{
            borderInlineEnd: "none",
            paddingInline: 20,
            fontSize: 16,
            fontWeight: 700,
          }}
        />
      </Sider>

      <Layout>
        <Content style={{ padding: "40px 48px" }}>{children}</Content>
      </Layout>
    </Layout>
  );
}
