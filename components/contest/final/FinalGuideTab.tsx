"use client";

import React from "react";
import { Descriptions, Space } from "antd";

type Props = {
  dailyLimit: number;
  resetTime: string;
};

export default function FinalGuideTab({ dailyLimit, resetTime }: Props) {
  return (
    <Space orientation="vertical" style={{ width: "100%" }} size="large">
      <Descriptions bordered size="small" column={1}>
        <Descriptions.Item label="진행 흐름">
          <ol style={{ margin: 0, paddingLeft: 18 }}>
            <li>파이프라인 또는 노트북에서 학습/추론 실행</li>
            <li>결과 파일 생성</li>
            <li>제출 탭에서 제출 요청</li>
          </ol>
        </Descriptions.Item>

        <Descriptions.Item label="주의사항">
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>대회별 하루 제출 제한: {dailyLimit}회, 초기화 시각 {resetTime}</li>
            <li>제출 파일 예시: submission.csv / model.pth</li>
            <li>Kubeflow 접근은 로그인/권한 기반으로 제어</li>
          </ul>
        </Descriptions.Item>
      </Descriptions>
    </Space>
  );
}
