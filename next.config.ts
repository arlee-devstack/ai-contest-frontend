import type { NextConfig } from "next";
import path from "path";

const allowedDevOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    proxyClientMaxBodySize: 100 * 1024 * 1024,
  },
  ...(allowedDevOrigins.length > 0 ? { allowedDevOrigins } : {}),
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${process.env.BACKEND_BASE_URL}/:path*`,
      },
    ];
  },
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  devIndicators: false,
};

export default nextConfig;
