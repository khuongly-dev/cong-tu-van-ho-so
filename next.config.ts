import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Mặc định 1 MB. Upload giấy tờ ở /portal cho phép file tới 4 MB (MAX_FILE_BYTES trong lib/documents.ts)
      // cộng phần đầu multipart. Vercel tự chặn body trên ~4,5 MB nên không đặt cao hơn.
      bodySizeLimit: "4.5mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
