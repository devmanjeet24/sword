import Link from "next/link";
import styles from "./NotFoundContent.module.css";

// The 404 message itself (no navbar/footer), shared by both not-found files.
export default function NotFoundContent() {
  return (
    <section className={`container ${styles.wrap}`}>
      <p className={styles.code}>404</p>
      <h1>This page could not be found</h1>
      <p className={styles.text}>The link may be broken, or the page may have moved.</p>
      <div className={styles.btns}>
        <Link href="/" className="btn btn-primary">Back to Home</Link>
        <Link href="/products" className="btn btn-outline">Browse All Products</Link>
      </div>
    </section>
  );
}
