import type { NextConfig } from "next";

const apiBaseUrl =
  process.env.API_BASE_URL ?? "http://localhost:5197";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiBaseUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
