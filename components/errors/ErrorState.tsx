"use client";

import Link from "next/link";
import { Button, Card, Result, Space } from "antd";

type ErrorStateProps = {
  status: "403" | "404";
  title: string;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
};

export default function ErrorState({
  status,
  title,
  description,
  primaryHref = "/",
  primaryLabel = "홈으로 이동",
  secondaryHref,
  secondaryLabel,
}: ErrorStateProps) {
  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "72px 24px" }}>
      <Card>
        <Result
          status={status}
          title={title}
          subTitle={description}
          extra={
            <Space wrap>
              <Link href={primaryHref}>
                <Button type="primary">{primaryLabel}</Button>
              </Link>
              {secondaryHref && secondaryLabel ? (
                <Link href={secondaryHref}>
                  <Button>{secondaryLabel}</Button>
                </Link>
              ) : null}
            </Space>
          }
        />
      </Card>
    </div>
  );
}
