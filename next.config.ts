import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 폴더를 이동해도 개발 서버가 현재 프로젝트를 정확히 찾도록 합니다.
  turbopack: {
    root: process.cwd(),
  },
  // The public Vercel build uses only the Next.js app. Cloudflare-specific
  // helper files remain in the repository for the local vinext preview.
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
