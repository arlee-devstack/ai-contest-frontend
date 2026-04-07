// components/qna/QnaForm.tsx
"use client";

import { Form, Input, Switch, Button, Space, message } from "antd";
import { useEffect } from "react";
import RichTextEditor from "@/components/editor/RichTextEditor";

type Props = {
  initialValues?: {
    title?: string;
    content?: string;
    is_private?: boolean;
  };
  onSubmit: (values: {
    title: string;
    content: string;
    is_private: boolean;
  }) => Promise<void>;
  loading?: boolean;
};

export default function QnaForm({
  initialValues,
  onSubmit,
  loading,
}: Props) {
  const [form] = Form.useForm();

  const content = Form.useWatch("content", form);

  const isEmptyHtml = (html?: string) => {
    if (!html) return true;
    const text = html.replace(/<[^>]*>/g, "").trim();
    return text.length === 0;
  };

  const handleFinish = async (values: any) => {
    if (isEmptyHtml(values.content)) {
      message.error("내용을 입력해주세요.");
      return;
    }
    await onSubmit(values);
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{
        title: initialValues?.title || "",
        content: initialValues?.content || "",
        is_private: initialValues?.is_private || false,
      }}
      onFinish={handleFinish}
    >
      <Form.Item
        label="제목"
        name="title"
        rules={[{ required: true, message: "제목을 입력하세요" }]}
      >
        <Input placeholder="제목을 입력하세요" />
      </Form.Item>

      <Form.Item label="내용" required>
        <RichTextEditor
          value={content}
          onChange={(html) => form.setFieldValue("content", html)}
        />
      </Form.Item>

      <Form.Item name="content" hidden rules={[{ required: true }]}>
        <Input />
      </Form.Item>

      <Form.Item name="is_private" valuePropName="checked">
        <Switch checkedChildren="비공개" unCheckedChildren="공개" />
      </Form.Item>

      <Space>
        <Button type="primary" htmlType="submit" loading={loading}>
          저장
        </Button>
      </Space>
    </Form>
  );
}