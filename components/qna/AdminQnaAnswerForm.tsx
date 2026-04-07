"use client";

import { Form, Input, Button, Card, Space, Typography, Popconfirm, message } from "antd";
import { useEffect, useState } from "react";
import RichTextEditor from "@/components/editor/RichTextEditor";

const { Text } = Typography;

type Props = {
  initialContent?: string | null;
  loading?: boolean;
  onCreate: (content: string) => Promise<void>;
  onUpdate: (content: string) => Promise<void>;
  onDelete: () => Promise<void>;
};

function isEmptyHtml(html?: string) {
  if (!html) return true;

  const stripped = html
    .replace(/<p><br><\/p>/g, "")
    .replace(/<br\s*\/?>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]*>/g, "")
    .trim();

  return stripped.length === 0;
}

export default function AdminQnaAnswerForm({
  initialContent,
  loading = false,
  onCreate,
  onUpdate,
  onDelete,
}: Props) {
  const [form] = Form.useForm();
  const [deleting, setDeleting] = useState(false);

  const content = Form.useWatch("content", form);
  const hasAnswer = !!initialContent;

  useEffect(() => {
    form.setFieldsValue({
      content: initialContent ?? "",
    });
  }, [initialContent, form]);

  const handleSubmit = async () => {
    const html = form.getFieldValue("content") as string;

    if (isEmptyHtml(html)) {
      message.error("답변 내용을 입력해주세요.");
      return;
    }

    if (hasAnswer) {
      await onUpdate(html);
    } else {
      await onCreate(html);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await onDelete();
      form.setFieldValue("content", "");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card
      title="관리자 답변"
      extra={
        hasAnswer ? <Text type="secondary">답변 수정 가능</Text> : <Text type="secondary">답변 등록 전</Text>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item label="답변 내용" required>
          <RichTextEditor
            value={content || ""}
            onChange={(html) => form.setFieldValue("content", html)}
          />
        </Form.Item>

        <Form.Item name="content" hidden>
          <Input />
        </Form.Item>

        <Space>
          <Button type="primary" onClick={handleSubmit} loading={loading}>
            {hasAnswer ? "답변 수정" : "답변 등록"}
          </Button>

          {hasAnswer && (
            <Popconfirm
              title="답변을 삭제할까요?"
              description="삭제하면 질문 상태가 다시 답변대기로 돌아갑니다."
              okText="삭제"
              cancelText="취소"
              onConfirm={handleDelete}
            >
              <Button danger loading={deleting}>
                답변 삭제
              </Button>
            </Popconfirm>
          )}
        </Space>
      </Form>
    </Card>
  );
}