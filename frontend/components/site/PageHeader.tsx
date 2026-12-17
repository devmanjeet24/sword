import Breadcrumbs, { type Crumb } from "./Breadcrumbs";
import styles from "./PageHeader.module.css";

// Shared top-of-page block: breadcrumbs, heading, optional intro line.
export default function PageHeader({ title, intro, crumbs }: { title: string; intro?: string; crumbs: Crumb[] }) {
  return (
    <div className={styles.head}>
      <div className="container">
        <Breadcrumbs items={crumbs} />
        <h1 className={styles.title}>{title}</h1>
        {intro && <p className={styles.intro}>{intro}</p>}
      </div>
    </div>
  );
}
