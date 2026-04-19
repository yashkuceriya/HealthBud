import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@healthbud/alerting", "@healthbud/schemas"],
  serverExternalPackages: ["@react-pdf/renderer"],
};

export default nextConfig;
