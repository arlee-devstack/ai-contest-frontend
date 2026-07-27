// components/qna/QnaForm.tsx
"use client";

import { App, Form, Input, Switch, Button, Space, Upload, Typography } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload/interface";
import { useState } from "react";
import RichTextEditor from "@/components/editor/RichTextEditor";

const { Text } = Typography;
const MAX_ATTACHMENT_SIZE_BYTES = 100 * 1024 * 1024;
const MAX_ATTACHMENT_SIZE_LABEL = "100MB";

type QnaFormValues = {
  title: string;
  content: string;
  is_private: boolean;
  files?: File[];
};

type Props = {
  initialValues?: {
    title?: string;
    content?: string;
    is_private?: boolean;
  };
  onSubmit: (values: QnaFormValues) => Promise<void>;
  loading?: boolean;
};

function getFilesFromUploadList(fileList: UploadFile[]): File[] {
  return fileList.flatMap((file) =>
    file.originFileObj ? [file.originFileObj as File] : []
  );
}

export default function QnaForm({
  initialValues,
  onSubmit,
  loading,
}: Props) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const isEmptyHtml = (html?: string) => {
    if (!html) return true;
    if (/<(img|iframe)\b|data-link-bookmark|data-youtube-video/i.test(html)) {
      return false;
    }
    const text = html
      .replace(/<br\s*\/?>/gi, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/<[^>]*>/g, "")
      .trim();
    return text.length === 0;
  };

  const handleFinish = async (values: QnaFormValues) => {
    if (isEmptyHtml(values.content)) {
      message.error("내용을 입력해주세요.");
      return;
    }
    await onSubmit({
      ...values,
      files: getFilesFromUploadList(fileList),
    });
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

      <Form.Item
        label="내용"
        name="content"
        required
        rules={[
          {
            validator: (_, value: string) =>
              isEmptyHtml(value)
                ? Promise.reject(new Error("내용을 입력해 주세요."))
                : Promise.resolve(),
          },
        ]}
      >
        <RichTextEditor />
      </Form.Item>

      <Form.Item name="is_private" valuePropName="checked">
        <Switch checkedChildren="비공개" unCheckedChildren="공개" />
      </Form.Item>

      <Form.Item label="첨부파일">
        <Upload
          multiple
          beforeUpload={(file) => {
            if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
              message.error(`파일은 ${MAX_ATTACHMENT_SIZE_LABEL} 이하만 첨부할 수 있습니다.`);
              return Upload.LIST_IGNORE;
            }
            return false;
          }}
          fileList={fileList}
          onChange={({ fileList: nextFileList }) => setFileList(nextFileList)}
        >
          <Button icon={<UploadOutlined />}>파일 선택</Button>
        </Upload>
        <Text type="secondary">
          파일당 최대 {MAX_ATTACHMENT_SIZE_LABEL}까지 첨부할 수 있습니다.
        </Text>
      </Form.Item>

      <Space>
        <Button type="primary" htmlType="submit" loading={loading}>
          저장
        </Button>
      </Space>
    </Form>
  );
}
