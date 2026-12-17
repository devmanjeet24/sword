"use client";

import { useReveal } from "@/lib/useReveal";

// Wrap any block to give it the fade/slide-up on scroll. `delay` (ms) staggers siblings.
export default function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}
