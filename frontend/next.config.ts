import type { NextConfig } from "next";

// Where the FastAPI backend lives (server-side only).
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // Same-origin setup: the browser only talks to Next.js, which proxies /api/* to FastAPI.
  // This keeps the httpOnly auth cookie first-party (no CORS / third-party cookie issues).
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
  images: {
    // Product, banner and logo pictures are stored on Cloudinary (free plan).
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
