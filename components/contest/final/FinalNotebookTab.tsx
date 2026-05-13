"use client";

import React, { useMemo } from "react";
import { Alert, Button, Space } from "antd";
import { LinkOutlined } from "@ant-design/icons";
import { buildNotebookUrl } from "@/lib/utils/notebook";
import type { FinalParticipation } from "./types";

type Props = {
  contestId: number;
  participation?: FinalParticipation | null;
  disabled?: boolean;
  disabledMessage?: string;
};

export default function FinalNotebookTab({
  contestId,
  participation,
  disabled,
  disabledMessage,
}: Props) {
  const canOpenNotebook =
    !disabled &&
    !!participation?.participating &&
    !!participation?.team_id &&
    participation?.role === "FINALIST";

  const notebookInfo = useMemo(() => {
    if (!participation?.participating || !participation?.team_id) return null;

    return buildNotebookUrl({
      contestId,
      teamId: participation.team_id,
    });
  }, [contestId, participation]);

  const onOpenNotebook = () => {
    if (!canOpenNotebook || !notebookInfo?.url) return;
    window.open(notebookInfo.url, "_blank", "noopener,noreferrer");
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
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

      {canOpenNotebook && participation?.team_id && (
        <Alert
          type="success"
          showIcon
          message="Notebook 접근 가능"
          description={
            <div>
              <div>namespace: {`c${contestId}_t${participation.team_id}`}</div>
              <div>notebook: {`c${contestId}_t${participation.team_id}`}</div>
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
