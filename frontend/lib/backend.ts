// Where the FastAPI backend lives (server-side only).
// In production a missing BACKEND_URL is an error, never a silent fall back to localhost.
export const BACKEND_URL = (() => {
  const url = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
  if (url) return url;
  if (process.env.NODE_ENV === "production") throw new Error("BACKEND_URL is not set. Add it in the hosting settings (e.g. https://your-api.onrender.com).");
  return "http://localhost:8000"; // local development only
})();
