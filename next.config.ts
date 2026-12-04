import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Go Route Handlers are experimental in Next.js 16.5.
  // They require the Turbopack build pipeline and Go 1.24+.
  experimental: {
    goRoutes: true,
  },
};

export default nextConfig;
