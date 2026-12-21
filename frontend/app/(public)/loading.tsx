// Shown for a moment while a page's data is loading (the navbar and footer stay in place).
// It is an empty block that only keeps the page tall enough, so nothing jumps and the design is unchanged.
export default function Loading() {
  return <div style={{ minHeight: "70vh" }} aria-busy="true" role="status"><span className="sr-only">Loading…</span></div>;
}
