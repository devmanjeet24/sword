import PageHeader from "./PageHeader";
import styles from "./PageShell.module.css";

type Props = {
  title: string;
  intro?: string;
  placeholder?: boolean; // shows the "Replace this content" notice
  children: React.ReactNode;
};

// Shared wrapper for simple content pages: title banner + readable column.
// Inside `children`, plain <h2>, <p>, <ul> get comfortable typography.
export default function PageShell({ title, intro, placeholder = true, children }: Props) {
  return (
    <>
      <PageHeader title={title} intro={intro} crumbs={[{ label: "Home", href: "/" }, { label: title }]} />
      <section className="section" style={{ paddingTop: "var(--space-8)" }}>
        <div className={`container ${styles.wrap}`}>
          {placeholder && (
            <p className={styles.notice} role="note">
              <strong>Placeholder:</strong> replace this content with your own before launch.
            </p>
          )}
          <div className={styles.prose}>{children}</div>
        </div>
      </section>
    </>
  );
}
