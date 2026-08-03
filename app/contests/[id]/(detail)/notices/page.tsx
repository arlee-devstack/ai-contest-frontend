"use client";

import { useMemo, useState } from "react";
import { Card, Empty, Input, List, Pagination, Space, Spin, Typography } from "antd";
import { useParams, useRouter } from "next/navigation";
import { usePublicNoticeList } from "@/lib/queries/usePublicNoticeList";
import { useContest } from "@/lib/queries/useContest";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";

const { Title, Text } = Typography;
const { Search } = Input;

export default function ContestNoticesPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const contestId = Number.parseInt(params.id, 10);
  const { data: contest } = useContest(contestId);
  const [searchInput, setSearchInput] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const { page, pageSize, setPagination, resetPage } = useUrlPagination();

  const queryParams = useMemo(
    () => ({
      contestId,
      page,
      page_size: pageSize,
      search: searchKeyword,
    }),
    [contestId, page, pageSize, searchKeyword]
  );

  const { data, isLoading, isFetching } = usePublicNoticeList(queryParams);
  const notices = data?.items ?? [];

  return (
    <Card>
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        <div>
          <Title level={4} style={{ marginBottom: 4 }}>
            공지사항
          </Title>
          <Text type="secondary">{contest?.title} 공지사항입니다.</Text>
        </div>

        <Search
          placeholder="공지사항 제목 검색"
          allowClear
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onSearch={(value) => {
            resetPage();
            setSearchKeyword(value.trim());
          }}
          enterButton="검색"
        />

        {isLoading ? (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <Spin />
          </div>
        ) : notices.length === 0 ? (
          <Empty description="공지사항이 없습니다." />
        ) : (
          <>
            <List
              loading={isFetching}
              dataSource={notices}
              renderItem={(item) => (
                <List.Item
                  onClick={() => router.push(`/contests/${contestId}/notices/${item.id}`)}
                  style={{ cursor: "pointer", padding: "16px 8px" }}
                >
                  <List.Item.Meta
                    title={<Text strong>{item.title}</Text>}
                    description={
                      <Text type="secondary">
                        {new Date(item.created_at).toLocaleString()}
                      </Text>
                    }
                  />
                </List.Item>
              )}
            />
            <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
              <Pagination
                current={page}
                pageSize={pageSize}
                total={data?.total ?? 0}
                onChange={setPagination}
                showSizeChanger
                pageSizeOptions={[10, 20, 50]}
              />
            </div>
          </>
        )}
      </Space>
    </Card>
  );
}
