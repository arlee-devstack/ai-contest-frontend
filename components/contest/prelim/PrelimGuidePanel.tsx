"use client";

import { Empty, Typography } from "antd";

const { Title } = Typography;

type PrelimGuidePanelProps = {
  rulesHtml?: string | null;
};

export default function PrelimGuidePanel({ rulesHtml }: PrelimGuidePanelProps) {
  const hasRules = !!rulesHtml?.trim();

  return (
    <div className="prelim-guide-card">
      <Title level={3} className="prelim-guide-title">
        예선 안내
      </Title>

      {hasRules ? (
        <div
          className="prelim-guide-content notice-editor-content"
          dangerouslySetInnerHTML={{ __html: rulesHtml ?? "" }}
        />
      ) : (
        <Empty description="등록된 예선 안내가 없습니다." />
      )}

      <style jsx>{`
        .prelim-guide-card {
          min-height: 420px;
          padding: 24px;
          border: 1px solid #e4e7ec;
          border-radius: 14px;
          background: #fff;
        }

        .prelim-guide-title {
          margin: 0 0 16px !important;
          color: #202124 !important;
          font-size: 20px !important;
          font-weight: 700 !important;
        }

        .prelim-guide-content {
          padding: 22px 24px;
          border: 1px solid #e6eaf0;
          border-radius: 10px;
          background: #f8fafc;
          color: #30343b;
          font-size: 15px;
          line-height: 1.7;
        }

        .prelim-guide-content :global(h1) {
          margin: 22px 0 10px;
          color: #111827;
          font-size: 20px;
          line-height: 1.35;
          font-weight: 700;
        }

        .prelim-guide-content :global(h2) {
          margin: 20px 0 10px;
          color: #111827;
          font-size: 18px;
          line-height: 1.4;
          font-weight: 700;
        }

        .prelim-guide-content :global(h3) {
          margin: 18px 0 8px;
          color: #111827;
          font-size: 16px;
          line-height: 1.45;
          font-weight: 700;
        }

        .prelim-guide-content :global(h1:first-child),
        .prelim-guide-content :global(h2:first-child),
        .prelim-guide-content :global(h3:first-child),
        .prelim-guide-content :global(p:first-child) {
          margin-top: 0;
        }

        .prelim-guide-content :global(p) {
          margin: 0 0 10px;
        }

        .prelim-guide-content :global(ul),
        .prelim-guide-content :global(ol) {
          margin: 8px 0 14px;
          padding-left: 22px;
        }

        .prelim-guide-content :global(li) {
          margin-bottom: 6px;
        }

        .prelim-guide-content :global(hr) {
          margin: 18px 0;
          border: 0;
          border-top: 1px solid #d8dee8;
        }

        @media (max-width: 768px) {
          .prelim-guide-card {
            min-height: auto;
            padding: 18px;
            border-radius: 12px;
          }

          .prelim-guide-title {
            font-size: 18px !important;
          }

          .prelim-guide-content {
            padding: 18px;
            font-size: 14px;
          }

          .prelim-guide-content :global(h1) {
            font-size: 18px;
          }

          .prelim-guide-content :global(h2) {
            font-size: 16px;
          }

          .prelim-guide-content :global(h3) {
            font-size: 15px;
          }
        }
      `}</style>
    </div>
  );
}
