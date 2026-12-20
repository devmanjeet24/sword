// Friendly message shown where content has not been added yet in the admin panel.
export default function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <section className="section">
      <div className="container" style={{ textAlign: "center" }}>
        <h2>{title}</h2>
        {text && <p style={{ color: "var(--charcoal-soft)", marginTop: "var(--space-3)" }}>{text}</p>}
      </div>
    </section>
  );
}
