import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@bulkbasket/shared-types"],
};

export default nextConfig;
