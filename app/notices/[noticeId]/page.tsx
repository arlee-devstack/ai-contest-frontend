"use client";

import { Spin } from "antd";
import { useParams } from "next/navigation";
import { usePublicNoticeDetail } from "@/lib/queries/usePublicNoticeDetail";
import NoticePublicDetail from "@/components/notices/NoticePublicDetail";

export default function NoticeDetailPage() {
  const params = useParams();
  const noticeId = params.noticeId as string;

  const { data, isLoading } = usePublicNoticeDetail(noticeId);

  if (isLoading) return <Spin />;

  if (!data) return <div>공지사항을 찾을 수 없습니다.</div>;

  return <NoticePublicDetail notice={data} />;
}