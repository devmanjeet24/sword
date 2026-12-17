// 5 stars with fractional fill (e.g. 4.8). Pure CSS/SVG, no images.
export default function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  const pct = Math.max(0, Math.min(5, rating)) / 5 * 100;
  const star = (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />
    </svg>
  );
  const row = (
    <span style={{ display: "inline-flex", gap: 2 }}>{star}{star}{star}{star}{star}</span>
  );
  return (
    <span role="img" aria-label={`Rated ${rating} out of 5`} style={{ position: "relative", display: "inline-block", lineHeight: 0 }}>
      <span style={{ color: "#e2d7bd", fill: "currentColor" }}>{row}</span>
      <span style={{ position: "absolute", inset: 0, width: `${pct}%`, overflow: "hidden", color: "var(--gold-dark)", fill: "currentColor", whiteSpace: "nowrap" }}>{row}</span>
    </span>
  );
}
