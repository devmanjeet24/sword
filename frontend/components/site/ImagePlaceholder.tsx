import styles from "./ImagePlaceholder.module.css";

type Props = {
  label?: string; // small caption, e.g. product name
  ratio?: string; // CSS aspect-ratio, e.g. "4 / 5"
  variant?: "maroon" | "gold" | "charcoal";
  className?: string;
};

// Stand-in for photos until real images exist. Pure CSS gradient + a blade motif.
export default function ImagePlaceholder({ label, ratio = "4 / 5", variant = "maroon", className = "" }: Props) {
  return (
    <div
      className={`${styles.box} ${styles[variant]} ${className}`}
      style={{ aspectRatio: ratio }}
      role="img"
      aria-label={label ? `Image placeholder: ${label}` : "Image placeholder"}
    >
      <span className={styles.blade} aria-hidden="true" />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}
