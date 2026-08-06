"use client";

import React from "react";
import { Descriptions, Empty, Space, Typography } from "antd";

const { Title } = Typography;

type Props = {
  dailyLimit: number;
  resetTime: string;
  rulesHtml?: string | null;
};

export default function FinalGuideTab({ dailyLimit, resetTime, rulesHtml }: Props) {
  const hasRules = !!rulesHtml?.trim();

  return (
    <Space orientation="vertical" style={{ width: "100%" }} size="large">
      <div>
        {hasRules ? (
          <div
            className="notice-editor-content"
            dangerouslySetInnerHTML={{ __html: rulesHtml ?? "" }}
          />
        ) : (
          <Empty description="등록된 본선 개요가 없습니다." />
        )}
      </div>
    </Space>
  );
}
