import { Star } from "lucide-react";

// 5 stars with fractional fill (e.g. 4.8), using the lucide Star icon.
export default function Stars({ rating, size = 18 }: { rating: number; size?: number }) {
  const pct = (Math.max(0, Math.min(5, rating)) / 5) * 100;
  const row = (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} strokeWidth={2} fill="currentColor" aria-hidden="true" />)}
    </span>
  );
  return (
    <span role="img" aria-label={`Rated ${rating} out of 5`} style={{ position: "relative", display: "inline-block", lineHeight: 0 }}>
      <span style={{ color: "#dccfae" }}>{row}</span>
      <span style={{ position: "absolute", inset: 0, width: `${pct}%`, overflow: "hidden", color: "var(--star)", whiteSpace: "nowrap" }}>{row}</span>
    </span>
  );
}
