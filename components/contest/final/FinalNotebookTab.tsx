"use client";

import React, { useMemo } from "react";
import { Alert, Button, Space } from "antd";
import { LinkOutlined } from "@ant-design/icons";
import { buildNotebookUrl } from "@/lib/utils/notebook";
import type { FinalParticipation } from "./types";

type Props = {
  contestSlug?: string;
  participation?: FinalParticipation | null;
  disabled?: boolean;
  disabledMessage?: string;
};

export default function FinalNotebookTab({
  contestSlug,
  participation,
  disabled,
  disabledMessage,
}: Props) {
  const notebookInfo = useMemo(() => {
    if (!participation?.participating || !participation?.team_id || !contestSlug) {
      return null;
    }

    return buildNotebookUrl({
      contestSlug,
      teamId: participation.team_id,
    });
  }, [contestSlug, participation]);

  const canOpenNotebook =
    !disabled &&
    !!participation?.participating &&
    !!participation?.team_id &&
    !!contestSlug &&
    participation?.role === "FINALIST" &&
    !!notebookInfo?.url;

  const onOpenNotebook = () => {
    if (!canOpenNotebook || !notebookInfo?.url) return;
    window.open(notebookInfo.url, "_blank", "noopener,noreferrer");
  };

  return (
    <Space orientation="vertical" style={{ width: "100%" }} size="large">
      {!participation?.participating && (
        <Alert type="warning" showIcon message="참가 중인 팀 정보가 없습니다." />
      )}

      {disabled && disabledMessage ? (
        <Alert type="warning" showIcon message={disabledMessage} />
      ) : null}

      {participation?.participating && participation?.role !== "FINALIST" && (
        <Alert
          type="warning"
          showIcon
          message="본선 진출자만 Notebook에 접근할 수 있습니다."
        />
      )}

      {participation?.participating &&
      participation?.role === "FINALIST" &&
      !notebookInfo ? (
        <Alert
          type="info"
          showIcon
          message="Kubeflow 접속 주소가 설정되지 않았습니다."
          description="본선 안내와 제출 기능은 이용할 수 있지만 Notebook 이동은 사용할 수 없습니다."
        />
      ) : null}

      {canOpenNotebook && notebookInfo && (
        <Alert
          type="success"
          showIcon
          message="Notebook 접근 가능"
          description={
            <div>
              <div>namespace: {notebookInfo.namespace}</div>
              <div>notebook: {notebookInfo.notebookName}</div>
            </div>
          }
        />
      )}

      <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
        <Button
          size="large"
          type="primary"
          icon={<LinkOutlined />}
          onClick={onOpenNotebook}
          disabled={!canOpenNotebook}
        >
          Notebook 이동
        </Button>
      </div>
    </Space>
  );
}
