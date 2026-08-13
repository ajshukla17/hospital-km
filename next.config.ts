import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === 'production';
const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL || (isProd ? '' : 'http://localhost:5000')).trim().replace(/\/+$/, '').replace(/\/api\/v1$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    if (!rawApiUrl) return [];
    return [
      {
        source: '/api/v1/:path*',
        destination: `${rawApiUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
