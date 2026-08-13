import type { NextConfig } from "next";

const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '').replace(/\/api\/v1$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${rawApiUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
