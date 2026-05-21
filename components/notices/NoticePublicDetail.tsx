"use client";

import { Card, Space, Typography } from "antd";
import { PaperClipOutlined } from "@ant-design/icons";
import { NoticeDetail } from "@/lib/api/notice.public.client";

const { Title, Text } = Typography;

interface Props {
  notice: NoticeDetail;
}

export default function NoticePublicDetail({ notice }: Props) {
  return (
    <Card
      styles={{
        body: {
          display: "flex",
          flexDirection: "column",
          minHeight: 360,
        },
      }}
    >
      <Title level={3}>{notice.title}</Title>

      <Text type="secondary">
        {new Date(notice.created_at).toLocaleString()}
      </Text>

      <div style={{ marginTop: 24 }}>
        <div
          className="notice-editor-content"
          dangerouslySetInnerHTML={{
            __html: notice.content_html,
          }}
        />
      </div>

      {notice.attachments_json?.length ? (
        <div style={{ marginTop: "auto", paddingTop: 24 }}>
          <Text strong>첨부파일</Text>
          <Space orientation="vertical" size={8} style={{ width: "100%", marginTop: 10 }}>
            {notice.attachments_json.map((attachment) => (
              <a
                key={attachment.key}
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <PaperClipOutlined /> {attachment.filename}
              </a>
            ))}
          </Space>
        </div>
      ) : null}
    </Card>
  );
}
