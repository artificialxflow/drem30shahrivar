import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Path aliases از طریق tsconfig.json تنظیم شده است
  // Turbopack به صورت پیش‌فرض در Next.js 16 فعال است
  // فقط از App Router استفاده می‌کنیم
};

export default nextConfig;
