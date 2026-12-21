import type { NextConfig } from "next";

// Where the FastAPI backend lives (server-side only). Read at BUILD time, so set it before deploying.
// In production a missing BACKEND_URL stops the build instead of silently pointing at localhost.
const BACKEND_URL = (() => {
  const url = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
  if (url) return url;
  if (process.env.NODE_ENV === "production") throw new Error("BACKEND_URL is not set. Add it in the hosting settings (e.g. https://your-api.onrender.com).");
  return "http://localhost:8000"; // local development only
})();

const nextConfig: NextConfig = {
  // Same-origin setup: the browser only talks to Next.js, which proxies /api/* to FastAPI.
  // This keeps the httpOnly auth cookie first-party (no CORS / third-party cookie issues).
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
  images: {
    // Pictures are already resized (max 1200px WebP) before they reach Cloudinary, so Vercel's own
    // image optimizer is skipped: it has a small monthly quota on the free plan.
    unoptimized: true,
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
