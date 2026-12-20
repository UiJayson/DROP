import type { NextConfig } from 'next';

import { adminSecurityHeaders } from './src/lib/security-headers';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@drop/shared', '@drop/ui-tokens', '@drop/api-client'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [...adminSecurityHeaders],
      },
    ];
  },
};

export default nextConfig;
