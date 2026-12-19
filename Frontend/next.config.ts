import type { NextConfig } from "next";
import packageJson from "./package.json";

const apiBaseUrl =
  process.env.API_BASE_URL ?? "http://localhost:5197";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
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
