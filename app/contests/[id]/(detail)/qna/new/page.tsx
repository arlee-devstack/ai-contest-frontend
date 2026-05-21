"use client";

import { useState } from "react";
import { Button, Card, Space, Typography, message } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useParams, useRouter } from "next/navigation";
import { LoginRequired } from "@/components/auth/RouteGuards";
import QnaForm from "@/components/qna/QnaForm";
import { createQna } from "@/lib/api/qna.client";

const { Title, Text } = Typography;

export default function ContestQnaCreatePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const contestId = Number.parseInt(params.id, 10);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values: {
    title: string;
    content: string;
    is_private: boolean;
    files?: File[];
  }) => {
    try {
      setSubmitting(true);
      const created = await createQna({
        contest_id: contestId,
        title: values.title,
        content: values.content,
        is_private: values.is_private,
        files: values.files,
      });

      message.success("질문이 등록되었습니다.");
      router.push(`/contests/${contestId}/qna/${created.id}`);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "질문 등록에 실패했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LoginRequired>
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <Space orientation="vertical" size={16} style={{ width: "100%", marginBottom: 16 }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => router.back()}
            style={{ paddingInline: 0, alignSelf: "flex-start" }}
          >
            뒤로가기
          </Button>

          <div>
            <Title level={3} style={{ marginBottom: 6 }}>
              질문 작성
            </Title>
            <Text type="secondary">이 대회와 관련된 질문을 작성해주세요.</Text>
          </div>
        </Space>

        <Card>
          <QnaForm onSubmit={handleSubmit} loading={submitting} />
        </Card>
      </div>
    </LoginRequired>
  );
}
