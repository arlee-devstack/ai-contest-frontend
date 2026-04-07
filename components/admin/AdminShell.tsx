"use client";

import { Layout, Menu, Typography } from "antd";
import {
  TrophyOutlined,
  NotificationOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";

const { Sider, Content } = Layout;

const items = [
  {
    key: "/admin/contests",
    icon: <TrophyOutlined />,
    label: <Link href="/admin/contests">대회관리</Link>,
  },
  {
    key: "/admin/notices",
    icon: <NotificationOutlined />,
    label: <Link href="/admin/notices">공지사항</Link>,
  },
  {
    key: "/admin/qna",
    icon: <MessageOutlined />,
    label: <Link href="/admin/qna">질의응답</Link>,
  }
];

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const selectedKey = items.find((item) =>
    pathname.startsWith(item.key)
  )?.key ?? "";

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        width={260}
        theme="light"
        style={{ borderRight: "1px solid #f0f0f0" }}
      >
        <div style={{ padding: 20 }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Workflow
          </Typography.Title>
        </div>

        <Menu mode="inline" selectedKeys={[selectedKey]} items={items} />
      </Sider>

      <Layout>
        <Content style={{ padding: 24 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}