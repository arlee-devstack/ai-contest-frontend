"use client";

import { useMemo, useState } from "react";
import {
  Card,
  Empty,
  Input,
  List,
  Pagination,
  Space,
  Spin,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { usePublicNoticeList } from "@/lib/queries/usePublicNoticeList";

const { Title, Text } = Typography;
const { Search } = Input;

export default function NoticesPage() {
  const router = useRouter();

  const [searchInput, setSearchInput] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 10;

  const queryParams = useMemo(
    () => ({
      page,
      page_size: pageSize,
      search: searchKeyword,
    }),
    [page, pageSize, searchKeyword]
  );

  const { data, isLoading, isFetching } = usePublicNoticeList(queryParams);

  const notices = data?.items ?? [];
  const total = data?.total ?? 0;

  const handleSearch = (value: string) => {
    setPage(1);
    setSearchKeyword(value.trim());
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px" }}>
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        <Title level={2} style={{ marginBottom: 0 }}>
          공지사항
        </Title>

        <Card>
          <Space direction="vertical" size={16} style={{ width: "100%" }}>
            <Search
              placeholder="공지사항 제목 검색"
              allowClear
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onSearch={handleSearch}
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
                      onClick={() => router.push(`/notices/${item.id}`)}
                      style={{
                        cursor: "pointer",
                        padding: "16px 8px",
                      }}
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

                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: 8,
                  }}
                >
                  <Pagination
                    current={page}
                    pageSize={pageSize}
                    total={total}
                    onChange={handlePageChange}
                    showSizeChanger={false}
                  />
                </div>
              </>
            )}
          </Space>
        </Card>
      </Space>
    </div>
  );
}