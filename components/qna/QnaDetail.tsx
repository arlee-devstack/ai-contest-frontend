"use client";

import { Button, Card, Divider, Space, Tag, Typography, Alert } from "antd";
import { ArrowLeftOutlined, LockOutlined, PaperClipOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import RichTextEditor from "@/components/editor/RichTextEditor";
import type { QnaQuestionDetail, QnaStatus } from "@/lib/api/qna.client";

const { Title, Text } = Typography;

type Props = {
  qna: QnaQuestionDetail;
  backHref?: string;
  showAnswer?: boolean;
};

function getStatusTag(status: QnaStatus) {
  switch (status) {
    case "OPEN":
      return <Tag color="default">답변대기</Tag>;
    case "ANSWERED":
      return <Tag color="green">답변완료</Tag>;
    case "CLOSED":
      return <Tag color="red">종료</Tag>;
    default:
      return <Tag>{status}</Tag>;
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("ko-KR");
}

export default function QnaDetail({ qna, backHref, showAnswer = true }: Props) {
  const router = useRouter();

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => {
          if (backHref) {
            router.push(backHref);
            return;
          }
          router.back();
        }}
        style={{ paddingInline: 0, alignSelf: "flex-start" }}
      >
        뒤로가기
      </Button>

      <Card>
        <Space orientation="vertical" size={14} style={{ width: "100%" }}>
          <div>
            <Space size={8} wrap>
              <Title level={3} style={{ margin: 0 }}>
                {qna.title}
              </Title>
              {qna.is_private && (
                <Tag icon={<LockOutlined />} color="gold">
                  비공개
                </Tag>
              )}
              {getStatusTag(qna.status)}
            </Space>
          </div>

          <Space size={16} wrap>
            <Text type="secondary">작성자: {qna.author_display_name}</Text>
            <Text type="secondary">작성일: {formatDate(qna.created_at)}</Text>
            {qna.updated_at !== qna.created_at && (
              <Text type="secondary">수정일: {formatDate(qna.updated_at)}</Text>
            )}
          </Space>

          {qna.is_private && (
            <Alert
              type="info"
              showIcon
              message="비공개 질문"
              description="비공개 질문은 작성자와 관리자만 확인할 수 있습니다."
            />
          )}

          <Divider style={{ margin: "8px 0" }} />

          <div>
            <Title level={5}>질문 내용</Title>
            <RichTextEditor
              value={qna.content || "<p></p>"}
              onChange={() => {}}
              readOnly
            />
          </div>

          {qna.attachments_json?.length ? (
            <div>
              <Title level={5}>첨부파일</Title>
              <Space orientation="vertical" size={8}>
                {qna.attachments_json.map((attachment) => (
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

          {showAnswer ? (
            <>
              <Divider style={{ margin: "8px 0" }} />

              <div>
                <Title level={5} style={{ marginBottom: 12 }}>
                  답변
                </Title>

                {qna.answer ? (
                  <RichTextEditor
                    value={qna.answer.content || "<p></p>"}
                    onChange={() => {}}
                    readOnly
                  />
                ) : (
                  <Alert
                    type="warning"
                    showIcon
                    message="아직 답변이 등록되지 않았습니다."
                  />
                )}
              </div>
            </>
          ) : null}
        </Space>
      </Card>
    </Space>
  );
}
