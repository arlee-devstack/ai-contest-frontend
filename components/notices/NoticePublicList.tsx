"use client";

import { List, Typography, Card } from "antd";
import { useRouter } from "next/navigation";
import { NoticeListItem } from "@/lib/api/notice.public.client";

const { Title, Text } = Typography;

interface Props {
  notices: NoticeListItem[];
}

export default function NoticePublicList({ notices }: Props) {
  const router = useRouter();

  return (
    <Card title="공지사항">
      <List
        dataSource={notices}
        renderItem={(item) => (
          <List.Item
            onClick={() => router.push(`/notices/${item.id}`)}
            style={{ cursor: "pointer" }}
          >
            <List.Item.Meta
              title={<Title level={5}>{item.title}</Title>}
              description={
                <Text type="secondary">
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              }
            />
          </List.Item>
        )}
      />
    </Card>
  );
}