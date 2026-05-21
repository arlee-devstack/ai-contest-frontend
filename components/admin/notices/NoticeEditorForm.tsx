"use client";

import {
  App,
  Button,
  Card,
  Col,
  Input,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  Upload,
} from "antd";
import { PaperClipOutlined, UploadOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload/interface";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Megaphone } from "lucide-react";
import RichTextEditor from "@/components/editor/RichTextEditor";
import { listAdminContests } from "@/lib/api/admin.client";
import type { AttachmentItem } from "@/lib/api/notice.client";

const { Title, Text } = Typography;
const MAX_ATTACHMENT_SIZE_BYTES = 100 * 1024 * 1024;
const MAX_ATTACHMENT_SIZE_LABEL = "100MB";

type NoticeEditorValues = {
  contest_id: number;
  title: string;
  content_html: string;
  is_published: boolean;
  files?: File[];
};

type Props = {
  mode: "create" | "edit";
  initialValues?: {
    contest_id?: number | null;
    title?: string;
    content_html?: string;
    attachments_json?: AttachmentItem[];
  };
  onSubmit?: (values: NoticeEditorValues) => void;
  onCancel?: () => void;
  submitting?: boolean;
};

function getFilesFromUploadList(fileList: UploadFile[]): File[] {
  return fileList.flatMap((file) =>
    file.originFileObj ? [file.originFileObj as File] : []
  );
}

export default function NoticeEditorForm({
  mode,
  initialValues,
  onSubmit,
  onCancel,
  submitting = false,
}: Props) {
  const { message } = App.useApp();
  const { data: contestsData, isLoading: contestsLoading } = useQuery({
    queryKey: ["admin-contests", "notice-editor"],
    queryFn: () => listAdminContests({ page: 1, pageSize: 10000 }),
  });

  const [contestId, setContestId] = useState<number | null>(
    initialValues?.contest_id ?? null
  );
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [contentHtml, setContentHtml] = useState(
    initialValues?.content_html ?? ""
  );
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const contestOptions =
    contestsData?.items.map((contest) => ({
      label: contest.title,
      value: contest.id,
      slug: contest.slug,
    })) ?? [];

  const selectedContest = contestsData?.items.find(
    (contest) => contest.id === contestId
  );

  const handleSubmit = () => {
    if (contestId == null) return;

    onSubmit?.({
      contest_id: contestId,
      title,
      content_html: contentHtml,
      is_published: true,
      files: getFilesFromUploadList(fileList),
    });
  };

  return (
    <div style={{ maxWidth: 1040, margin: "0 auto" }}>
      <Card
        className="notice-editor-form-card"
        styles={{
          body: {
            padding: 0,
          },
        }}
      >
        <div className="notice-editor-form-header">
          <span className="notice-editor-form-icon" aria-hidden>
            <Megaphone size={24} strokeWidth={1.8} />
          </span>
          <div>
            <Title level={3} className="notice-editor-form-title">
              {mode === "create" ? "공지사항 작성" : "공지사항 수정"}
            </Title>
            <Text className="notice-editor-form-description">
              공지가 노출될 경진대회를 선택하고 제목과 본문을 입력하세요.
            </Text>
          </div>
        </div>

        <div className="notice-editor-form-body">
          <Space orientation="vertical" size={24} style={{ width: "100%" }}>
            <Row gutter={[24, 24]}>
              <Col xs={24}>
                <Space orientation="vertical" size={10} style={{ width: "100%" }}>
                  <Text strong className="notice-editor-form-label">
                    경진대회 <span>*</span>
                  </Text>
                <Select
                  size="large"
                  showSearch
                  loading={contestsLoading}
                  value={contestId}
                  onChange={setContestId}
                  options={contestOptions}
                  optionFilterProp="label"
                  optionRender={(option) => (
                    <Space size={10}>
                      <span>{option.data.label}</span>
                      {option.data.slug ? (
                        <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                          {option.data.slug}
                        </Tag>
                      ) : null}
                    </Space>
                  )}
                  placeholder="경진대회를 선택하세요"
                  suffixIcon={selectedContest?.slug ? (
                    <Tag color="blue" style={{ marginInlineEnd: 2 }}>
                      {selectedContest.slug}
                    </Tag>
                  ) : undefined}
                  style={{ width: "100%" }}
                  className="notice-editor-form-control"
                />
              </Space>
            </Col>

              <Col xs={24}>
                <Space orientation="vertical" size={10} style={{ width: "100%" }}>
                  <div className="notice-editor-form-label-row">
                    <Text strong className="notice-editor-form-label">
                      제목 <span>*</span>
                    </Text>
                    <Text type="secondary">{title.length} / 100</Text>
                  </div>
                <Input
                  size="large"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  placeholder="공지사항 제목을 입력하세요"
                  className="notice-editor-form-control"
                />
              </Space>
            </Col>
          </Row>

            <Space orientation="vertical" size={10} style={{ width: "100%" }}>
              <Text strong className="notice-editor-form-label">
                내용 <span>*</span>
              </Text>
            <RichTextEditor
              value={contentHtml}
              onChange={setContentHtml}
                minHeight={380}
            />
          </Space>

            <Space orientation="vertical" size={10} style={{ width: "100%" }}>
              <Text strong className="notice-editor-form-label">첨부파일</Text>
              {initialValues?.attachments_json?.length ? (
                <div className="notice-editor-existing-files">
                  {initialValues.attachments_json.map((attachment) => (
                    <a
                      key={attachment.key}
                      href={attachment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <PaperClipOutlined /> {attachment.filename}
                    </a>
                  ))}
                </div>
              ) : null}
              <Upload
                multiple
                beforeUpload={(file) => {
                  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
                    message.error(
                      `파일은 ${MAX_ATTACHMENT_SIZE_LABEL} 이하만 첨부할 수 있습니다.`
                    );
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
                수정 시 새 파일은 기존 첨부파일 목록에 추가됩니다.
              </Text>
            </Space>
          </Space>
        </div>

        <div className="notice-editor-form-footer">
            <Button
              size="large"
              onClick={onCancel}
              disabled={submitting}
              style={{
                minWidth: 100,
                height: 42,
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
              loading={submitting}
              disabled={contestId == null || !title.trim()}
              style={{
                minWidth: 112,
                height: 42,
                borderRadius: 10,
                fontWeight: 600,
                boxShadow: "none",
              }}
            >
              {mode === "create" ? "저장" : "수정 저장"}
            </Button>
        </div>
      </Card>

      <style jsx global>{`
        .notice-editor-form-card.ant-card {
          border: 1px solid #eef0f4;
          border-top: 3px solid #004190;
          border-radius: 12px;
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06);
          overflow: hidden;
        }

        .notice-editor-form-header {
          display: flex;
          gap: 12px;
          padding: 26px 46px 24px;
          border-bottom: 1px solid #f0f2f5;
          background: #fff;
        }

        .notice-editor-form-icon {
          color: #004190;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          margin-top: 2px;
        }

        .notice-editor-form-title.ant-typography {
          margin: 0 0 6px;
          font-size: 22px;
          line-height: 1.25;
          letter-spacing: 0;
        }

        .notice-editor-form-description.ant-typography {
          color: #8c8c8c;
          font-size: 14px;
        }

        .notice-editor-form-body {
          padding: 28px 46px 32px;
          background: #fff;
        }

        .notice-editor-form-label.ant-typography {
          font-size: 14px;
        }

        .notice-editor-form-label span {
          color: #ff4d4f;
        }

        .notice-editor-form-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .notice-editor-form-control.ant-input,
        .notice-editor-form-control .ant-select-selector {
          border-color: #edf0f2 !important;
          border-radius: 12px !important;
          box-shadow: none !important;
        }

        .notice-editor-form-control.ant-input {
          height: 44px;
          font-size: 14px;
          padding-inline: 14px;
        }

        .notice-editor-form-control .ant-select-selector {
          min-height: 44px;
          padding-inline: 14px !important;
        }

        .notice-editor-form-control .ant-select-selection-item,
        .notice-editor-form-control .ant-select-selection-placeholder {
          font-size: 14px;
          line-height: 42px !important;
        }

        .notice-editor-form-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 20px 46px 24px;
          border-top: 1px solid #f0f2f5;
          background: #fafafa;
        }

        .notice-editor-existing-files {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .notice-editor-existing-files a {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border: 1px solid #edf0f2;
          border-radius: 8px;
          color: #004190;
          background: #f8fbff;
        }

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
