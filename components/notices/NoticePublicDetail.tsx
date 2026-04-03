"use client";

import { Card, Typography } from "antd";
import { NoticeDetail } from "@/lib/api/notice.public.client";

const { Title, Text } = Typography;

interface Props {
  notice: NoticeDetail;
}

export default function NoticePublicDetail({ notice }: Props) {
  return (
    <Card>
      <Title level={3}>{notice.title}</Title>

      <Text type="secondary">
        {new Date(notice.created_at).toLocaleString()}
      </Text>

      <div style={{ marginTop: 24 }}>
        <div
          dangerouslySetInnerHTML={{
            __html: notice.content_html,
          }}
        />
      </div>
    </Card>
  );
}