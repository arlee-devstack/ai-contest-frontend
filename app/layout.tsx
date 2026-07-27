import type { Metadata } from "next";
import "./globals.css";
import "antd/dist/reset.css";
import "katex/dist/katex.min.css";
import "./antd-overrides.css";
import { ConfigProvider, theme, App as AntdApp } from "antd";
import QueryProvider from "@/providers/QueryProvider";
import AppShell from "@/components/layout/AppShell";
import MaintenanceGate from "@/components/maintenance/MaintenanceGate";
import ExternalLinkWarning from "@/components/editor/ExternalLinkWarning";

const fontFamily =
  '"Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

export const metadata: Metadata = {
  title: "AI Contest",
  description: "AI contest platform",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.removeAttribute('data-hwp-extension');document.documentElement.removeAttribute('data-hwp-extension-version');",
          }}
        />
        <ConfigProvider
          theme={{
            algorithm: theme.defaultAlgorithm,
            token: {
              fontFamily,
              colorPrimary: "#004190",
              colorInfo: "#1387C8",
              colorLink: "#004190",
              borderRadius: 12,
              colorBgLayout: "#F6F8FB",
              colorBorder: "#E5E7EB",
            },
            components: {
              Button: {
                borderRadius: 12,
                fontWeight: 600,
                colorPrimary: "#004190",
                colorPrimaryHover: "#1387C8",
                colorPrimaryActive: "#00306A",
              },
              Layout: {
                headerBg: "#ffffff",
                bodyBg: "#F6F8FB",
                siderBg: "#ffffff",
              },
              Menu: {
                itemBorderRadius: 10,
                itemSelectedBg: "rgba(0, 65, 144, 0.10)",
                itemSelectedColor: "#004190",
                itemHoverColor: "#004190",
              },
              Card: {
                borderRadiusLG: 16,
              },
              Table: {
                headerBg: "#F6F8FB",
                headerColor: "#0F172A",
                borderColor: "#E5E7EB",
                rowHoverBg: "rgba(0, 65, 144, 0.06)",
              },
              Tabs: {
                itemSelectedColor: "#004190",
                inkBarColor: "#004190",
                itemHoverColor: "#1387C8",
              },
              Tag: {
                defaultBg: "rgba(0, 65, 144, 0.08)",
                defaultColor: "#004190",
              },
            },
          }}
        >
          <AntdApp>
            <ExternalLinkWarning />
            <QueryProvider>
              <MaintenanceGate>
                <AppShell>{children}</AppShell>
              </MaintenanceGate>
            </QueryProvider>
          </AntdApp>
        </ConfigProvider>
      </body>
    </html>
  );
}
