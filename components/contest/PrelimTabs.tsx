"use client";

import { Alert, Button } from "antd";
import type { TabsProps } from "antd";
import { Tabs } from "antd";
import { ExportOutlined } from "@ant-design/icons";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import PrelimGuidePanel from "@/components/contest/prelim/PrelimGuidePanel";
import PrelimQuizTypeSelect from "@/components/contest/prelim/PrelimQuizTypeSelect";
import { useContest } from "@/lib/queries/useContest";
import { PERIOD_UNAVAILABLE_MESSAGE } from "@/lib/contestPhases";
import { useContestPhases } from "@/lib/hooks/useContestPhases";
import { useAuth } from "@/lib/useAuth";

const TAB_KEYS = ["guide", "quiz", "labeling"] as const;
type TabKey = (typeof TAB_KEYS)[number];

function getTab(sp: ReturnType<typeof useSearchParams>, hasLabeling: boolean): TabKey {
  const t = (sp.get("tab") ?? "quiz") as TabKey;
  if (!(TAB_KEYS as readonly string[]).includes(t)) return "quiz";
  if (t === "labeling" && !hasLabeling) return "quiz";
  return t;
}

function LabelingPanel({ labelingUrl }: { labelingUrl?: string | null }) {
  return (
    <div className="prelim-labeling-card">
      <div className="prelim-labeling-connect">
        {labelingUrl ? (
          <>
            <span>팀장 계정으로만 레이블링 작업을 진행할 수 있습니다.</span>
            <Button
              type="primary"
              size="large"
              href={labelingUrl}
              target="_blank"
              rel="noopener noreferrer"
              icon={<ExportOutlined />}
              iconPosition="end"
              className="prelim-labeling-button"
            >
              레이블링 시작하기
            </Button>
          </>
        ) : (
          <span>등록된 레이블링 링크가 없습니다.</span>
        )}
      </div>
    </div>
  );
}

export default function PrelimTabs() {
  const router = useRouter();
  const sp = useSearchParams();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const contestId = Number(id);
  const { data: contest } = useContest(contestId);
  const phases = useContestPhases(contest);
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";

  const hasLabeling = contest?.hasPreliminaryLabeling === true;
  const activeKey = getTab(sp, hasLabeling);

  const items: TabsProps["items"] = [
    {
      key: "guide",
      label: "예선 안내",
      children: <PrelimGuidePanel rulesHtml={contest?.preliminaryRules} />,
    },
    {
      key: "quiz",
      label: "퀴즈",
      children: (
        <PrelimQuizTypeSelect
          contestId={id}
          disabled={!isAdmin && !phases.canSubmitPrelimQuiz}
          disabledMessage={
            phases.prelimEnded
              ? "예선 제출 기간이 종료되었습니다."
              : PERIOD_UNAVAILABLE_MESSAGE
          }
        />
      ),
    },
    ...(hasLabeling
      ? [
          {
            key: "labeling",
            label: "레이블링",
            children: <LabelingPanel labelingUrl={contest?.preliminaryLabelingUrl} />,
          },
        ]
      : []),
  ];

  return (
    <div className="prelim-tabs-shell">
      {!isAdmin && phases.prelimEnded && (
        <Alert
          type="warning"
          showIcon
          message="예선 제출 기간이 종료되었습니다."
          className="prelim-tabs-alert"
        />
      )}
      <Tabs
        activeKey={activeKey}
        items={items}
        className="prelim-tabs"
        onChange={(key) => {
          router.replace(`/contests/${id}/prelim?tab=${key}`);
        }}
      />

      <style jsx global>{`
        .prelim-tabs-shell {
          min-height: 100%;
          padding: 0 0 24px;
          background: transparent;
        }

        .prelim-tabs-alert {
          margin: 16px 0 0;
        }

        .prelim-tabs.ant-tabs > .ant-tabs-nav {
          margin: 0 0 16px;
        }

        .prelim-tabs.ant-tabs > .ant-tabs-nav::before {
          border-bottom-color: #e2e5ea;
        }

        .prelim-tabs.ant-tabs .ant-tabs-tab {
          padding: 10px 8px 8px;
          font-size: 15px;
          font-weight: 600;
        }

        .prelim-tabs.ant-tabs .ant-tabs-tab + .ant-tabs-tab {
          margin-left: 16px;
        }

        .prelim-tabs.ant-tabs .ant-tabs-tab .ant-tabs-tab-btn {
          color: #8b8b8b;
        }

        .prelim-tabs.ant-tabs .ant-tabs-tab-active .ant-tabs-tab-btn {
          color: #073b8f;
        }

        .prelim-tabs.ant-tabs .ant-tabs-ink-bar {
          height: 2px;
          background: #073b8f;
        }

        .prelim-tabs.ant-tabs .ant-tabs-content-holder {
          padding: 0;
        }

        .prelim-labeling-card {
          padding: 39px;
          border: 1px solid #e4e7ec;
          border-radius: 18px;
          background: #fff;
        }

        .prelim-labeling-connect {
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 104px;
          padding: 24px 30px;
          border: 1px solid #e2e5ea;
          border-radius: 12px;
          background: #fafbfc;
          color: #4b5563;
          font-size: 16px;
          line-height: 1.55;
        }

        .prelim-labeling-button.ant-btn {
          min-width: 170px;
          height: 44px;
          border-radius: 7px;
          background: #073486;
          font-size: 15px;
          font-weight: 700;
        }

        .prelim-labeling-button.ant-btn:hover,
        .prelim-labeling-button.ant-btn:focus {
          background: #0a409e !important;
        }

        @media (max-width: 768px) {
          .prelim-tabs-shell {
            padding: 0 0 20px;
          }

          .prelim-tabs.ant-tabs .ant-tabs-tab {
            padding: 9px 3px 7px;
            font-size: 14px;
          }

          .prelim-tabs.ant-tabs .ant-tabs-tab + .ant-tabs-tab {
            margin-left: 10px;
          }

          .prelim-labeling-card {
            padding: 20px;
            border-radius: 14px;
          }

          .prelim-labeling-connect {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
            min-height: auto;
            padding: 20px;
            font-size: 15px;
          }

          .prelim-labeling-button.ant-btn {
            width: 100%;
            min-width: 0;
            height: 42px;
            font-size: 15px;
          }
        }
      `}</style>
    </div>
  );
}
