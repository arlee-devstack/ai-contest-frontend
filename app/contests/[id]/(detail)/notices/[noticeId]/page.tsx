"use client";

import { Button, Spin } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useParams, useRouter } from "next/navigation";
import { usePublicNoticeDetail } from "@/lib/queries/usePublicNoticeDetail";
import NoticePublicDetail from "@/components/notices/NoticePublicDetail";

export default function ContestNoticeDetailPage() {
  const router = useRouter();
  const params = useParams<{ noticeId: string }>();
  const { data, isLoading } = usePublicNoticeDetail(params.noticeId);

  if (isLoading) return <Spin />;

  if (!data) return <div>공지사항을 찾을 수 없습니다.</div>;

  return (
    <>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => router.back()}
        style={{ marginBottom: 12, paddingInline: 0 }}
      >
        뒤로가기
      </Button>
      <NoticePublicDetail notice={data} />
    </>
  );
}
