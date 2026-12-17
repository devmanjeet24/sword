"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site";
import { useCart } from "@/lib/cart";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { totalItems: cartCount, openCart } = useCart();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false); // mobile panel
  const [mobileCats, setMobileCats] = useState(false); // mobile categories expander
  const [dropdownOpen, setDropdownOpen] = useState(false); // desktop dropdown (click/keyboard)

  // Subtle shadow once the page is scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus after navigating (adjusting state during render, per React docs).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setDropdownOpen(false);
  }

  const isActive = (href: string, hasChildren?: boolean) =>
    hasChildren ? pathname.startsWith("/category") : href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ""}`}>
      <div className={`container ${styles.bar}`}>
        <Link href="/" className={styles.logo}>{siteConfig.logoText}</Link>

        {/* Desktop links */}
        <nav className={styles.desktopNav} aria-label="Main">
          {siteConfig.nav.map((item) =>
            item.children ? (
              <div
                key={item.label}
                className={`${styles.dropdown} ${dropdownOpen ? styles.open : ""}`}
                onMouseLeave={() => setDropdownOpen(false)}
              >
                <button
                  type="button"
                  className={`${styles.link} ${isActive(item.href, true) ? styles.active : ""}`}
                  aria-haspopup="true"
                  aria-expanded={dropdownOpen}
                  onClick={() => setDropdownOpen((o) => !o)}
                >
                  {item.label} <span className={styles.caret} aria-hidden="true">▾</span>
                </button>
                <ul className={styles.menu}>
                  {item.children.map((c) => (
                    <li key={c.href}>
                      <Link href={c.href} className={pathname === c.href ? styles.active : ""}>{c.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <Link key={item.href} href={item.href} className={`${styles.link} ${isActive(item.href) ? styles.active : ""}`}>
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className={styles.actions}>
          <button type="button" className={styles.cart} onClick={openCart} aria-label={`Open cart, ${cartCount} items`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6.2" />
              <circle cx="9.5" cy="20" r="1.3" />
              <circle cx="17" cy="20" r="1.3" />
            </svg>
            {/* key={cartCount} remounts the badge so the pop animation replays on every change */}
            {cartCount > 0 && <span key={cartCount} className={styles.badge}>{cartCount}</span>}
          </button>

          <button
            type="button"
            className={styles.burger}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      {/* Mobile slide-down panel */}
      <nav className={`${styles.panel} ${menuOpen ? styles.panelOpen : ""}`} aria-label="Mobile" aria-hidden={!menuOpen}>
        <div className={styles.panelInner}>
          {siteConfig.nav.map((item) =>
            item.children ? (
              <div key={item.label}>
                <button
                  type="button"
                  className={`${styles.mLink} ${isActive(item.href, true) ? styles.active : ""}`}
                  aria-expanded={mobileCats}
                  onClick={() => setMobileCats((o) => !o)}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  {item.label} <span aria-hidden="true">{mobileCats ? "−" : "+"}</span>
                </button>
                {mobileCats && (
                  <ul className={styles.mSub}>
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} tabIndex={menuOpen ? 0 : -1}>{c.label}</Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <Link key={item.href} href={item.href} tabIndex={menuOpen ? 0 : -1}
                className={`${styles.mLink} ${isActive(item.href) ? styles.active : ""}`}>
                {item.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </header>
  );
}
