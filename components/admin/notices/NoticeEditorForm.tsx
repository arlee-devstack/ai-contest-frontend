"use client";

import {
  Button,
  Card,
  Col,
  Divider,
  Input,
  Row,
  Space,
  Typography,
} from "antd";
import { useMemo, useState } from "react";
import RichTextEditor from "@/components/editor/RichTextEditor";

const { Title, Text } = Typography;

type Props = {
  mode: "create" | "edit";
  initialValues?: {
    title?: string;
    content_html?: string;
  };
  onSubmit?: (values: {
    title: string;
    content_html: string;
    is_published: boolean;
  }) => void;
  onCancel?: () => void;
};

export default function NoticeEditorForm({
  mode,
  initialValues,
  onSubmit,
  onCancel,
}: Props) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [contentHtml, setContentHtml] = useState(
    initialValues?.content_html ?? ""
  );

  const previewHtml = useMemo(() => {
    return contentHtml?.trim() ? contentHtml : "<p>미리보기 내용이 없습니다.</p>";
  }, [contentHtml]);

  const handleSubmit = () => {
    onSubmit?.({
      title,
      content_html: contentHtml,
      is_published: true,
    });
  };

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto" }}>
      <Card
        styles={{
          body: {
            padding: 32,
          },
        }}
      >
        <Space direction="vertical" size={24} style={{ width: "100%" }}>
          <div>
            <Title level={3} style={{ marginBottom: 8 }}>
              {mode === "create" ? "공지사항 작성" : "공지사항 수정"}
            </Title>
            <Text type="secondary">
              공지 제목과 본문을 입력하세요.
            </Text>
          </div>

          <Divider style={{ margin: 0 }} />

          <Row gutter={[24, 24]}>
            <Col xs={24} lg={24}>
              <Space direction="vertical" size={8} style={{ width: "100%" }}>
                <Text strong>제목</Text>
                <Input
                  size="large"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="공지사항 제목을 입력하세요"
                />
              </Space>
            </Col>
          </Row>

          <Space direction="vertical" size={8} style={{ width: "100%" }}>
            <Text strong>내용</Text>
            <RichTextEditor
              value={contentHtml}
              onChange={setContentHtml}
              minHeight={420}
            />
          </Space>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
            }}
          >
            <Button
              size="large"
              onClick={onCancel}
              style={{
                minWidth: 96,
                borderRadius: 10,
                fontWeight: 600,
              }}
            >
              취소
            </Button>

            <Button
              type="primary"
              size="large"
              onClick={handleSubmit}
              style={{
                minWidth: 96,
                borderRadius: 10,
                fontWeight: 600,
                boxShadow: "none",
              }}
            >
              {mode === "create" ? "저장" : "수정 저장"}
            </Button>
          </div>
        </Space>
      </Card>

      <style jsx global>{`
        .notice-preview-render {
          color: #1f1f1f;
          font-size: 15px;
          line-height: 1.75;
          word-break: break-word;
        }

        .notice-preview-render h1 {
          font-size: 30px;
          line-height: 1.3;
          font-weight: 700;
          margin: 0 0 16px;
        }

        .notice-preview-render h2 {
          font-size: 24px;
          line-height: 1.35;
          font-weight: 700;
          margin: 0 0 14px;
        }

        .notice-preview-render h3 {
          font-size: 20px;
          line-height: 1.4;
          font-weight: 700;
          margin: 0 0 12px;
        }

        .notice-preview-render p {
          margin: 0 0 12px;
        }

        .notice-preview-render code {
          background: #f5f5f5;
          border: 1px solid #e8e8e8;
          border-radius: 6px;
          padding: 2px 6px;
          font-size: 13px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        }

        .notice-preview-render pre {
          background: #141414;
          color: #f5f5f5;
          border-radius: 10px;
          padding: 14px 16px;
          margin: 16px 0;
          overflow-x: auto;
        }

        .notice-preview-render pre code {
          background: transparent;
          border: none;
          padding: 0;
          color: inherit;
        }

        .notice-preview-render img {
          max-width: 100%;
          height: auto;
          border-radius: 10px;
          margin: 12px 0;
        }
      `}</style>
    </div>
  );
}