import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    "https://preview-chat-7449e9b5-1ece-4f88-bba7-e394523bfe8c.space.z.ai",
    "elixiraw.com",
    "www.elixiraw.com",
    "https://elixiraw.com",
    "https://www.elixiraw.com",
  ],
};

export default nextConfig;
