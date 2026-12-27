import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // The default is 1 MB. Document uploads at /portal allow files up to 4 MB (MAX_FILE_BYTES in lib/documents.ts)
      // plus multipart overhead. Vercel itself blocks bodies above about 4.5 MB, so do not go higher.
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
