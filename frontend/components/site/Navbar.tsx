"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Phone, ShoppingBag, Menu, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { useCart } from "@/lib/cart";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { useSite } from "@/lib/SiteContext";
import { telLink, whatsappLink } from "@/lib/site";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { totalItems, openCart } = useCart();
  const site = useSite();
  type NavItem = { label: string; href: string; children?: { label: string; href: string; description?: string }[] };
  // Menu built from the categories created in the admin panel.
  const nav: NavItem[] = [
    { label: "Home", href: "/" },
    ...(site.categories.length > 0
      ? [{ label: "Categories", href: "/products", children: site.categories.map((c) => ({ label: c.name, href: `/category/${c.slug}`, description: c.description })) }]
      : []),
    { label: "All Products", href: "/products" },
  ];
  const wa = whatsappLink(site.contact);
  const tel = telLink(site.contact);
  const storeName = site.store.name || "Store";
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false); // mobile panel
  const [mobileCats, setMobileCats] = useState(false); // mobile accordion
  const [dropdownOpen, setDropdownOpen] = useState(false); // desktop dropdown

  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useFocusTrap(menuOpen, panelRef, closeMenu, closeBtnRef);

  // Navbar turns solid after ~24px of scrolling.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus after navigating (state adjusted during render, per React docs).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setDropdownOpen(false);
  }

  // Close the mobile panel if the window grows to desktop width.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setMenuOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Tell the floating buttons (and anything else) that the mobile menu is open.
  useEffect(() => {
    if (menuOpen) document.body.setAttribute("data-menu-open", "true");
    else document.body.removeAttribute("data-menu-open");
    return () => document.body.removeAttribute("data-menu-open");
  }, [menuOpen]);

  // ----- desktop dropdown: hover (with small delays), click, keyboard -----
  const openSoon = () => { clearTimeout(hoverTimer.current); hoverTimer.current = setTimeout(() => setDropdownOpen(true), 80); };
  const closeSoon = () => { clearTimeout(hoverTimer.current); hoverTimer.current = setTimeout(() => setDropdownOpen(false), 180); };
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const menuItems = () => Array.from(dropdownRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  const onDropdownKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && dropdownOpen) {
      setDropdownOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setDropdownOpen(true);
      const items = menuItems();
      if (items.length === 0) { setTimeout(() => menuItems()[0]?.focus(), 30); return; }
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i <= 0 ? items.length - 1 : i - 1);
      items[next].focus();
    }
  };
  const onDropdownBlur = (e: React.FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropdownOpen(false);
  };

  const isActive = (href: string, hasChildren?: boolean) =>
    hasChildren ? pathname.startsWith("/category") : href === "/" ? pathname === "/" : pathname.startsWith(href);

  const clear = isHome && site.has_banners && !scrolled; // transparent over the hero
  const cartLabel = `Open cart, ${totalItems} ${totalItems === 1 ? "item" : "items"}`;

  return (
    <>
      <header className={`${styles.header} ${clear ? styles.clear : styles.solid} ${scrolled ? styles.scrolled : ""}`}>
        <div className={styles.inner}>
          <Link href="/" className={styles.logo}>
            {site.store.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- logo size is unknown, so a plain img keeps its natural ratio
              <img src={site.store.logo_url} alt={storeName} style={{ height: 40, width: "auto", maxWidth: 180 }} />
            ) : (
              storeName
            )}
          </Link>

          {/* ---------- Desktop nav ---------- */}
          <nav className={styles.desktopNav} aria-label="Main">
            {nav.map((item) =>
              item.children ? (
                <div
                  key={item.label}
                  ref={dropdownRef}
                  className={styles.dropdown}
                  onMouseEnter={openSoon}
                  onMouseLeave={closeSoon}
                  onKeyDown={onDropdownKey}
                  onBlur={onDropdownBlur}
                >
                  <button
                    ref={triggerRef}
                    type="button"
                    className={`${styles.link} ${isActive(item.href, true) ? styles.active : ""}`}
                    aria-haspopup="menu"
                    aria-expanded={dropdownOpen}
                    onClick={() => { clearTimeout(hoverTimer.current); setDropdownOpen((o) => !o); }}
                  >
                    {item.label}
                    <ChevronDown size={18} strokeWidth={2} className={`${styles.chevron} ${dropdownOpen ? styles.chevronOpen : ""}`} aria-hidden="true" />
                  </button>

                  <div className={`${styles.menuPos} ${dropdownOpen ? styles.menuOpen : ""}`}>
                    <ul className={styles.menu} role="menu">
                      {item.children.map((c) => (
                        <li key={c.href} role="none">
                          <Link
                            href={c.href}
                            role="menuitem"
                            tabIndex={dropdownOpen ? 0 : -1}
                            className={`${styles.menuItem} ${pathname === c.href ? styles.menuItemActive : ""}`}
                          >
                            <span className={styles.menuName}>{c.label}</span>
                            {c.description && <span className={styles.menuDesc}>{c.description}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <Link key={item.href} href={item.href} className={`${styles.link} ${isActive(item.href) ? styles.active : ""}`}>
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className={styles.actions}>
            <button type="button" className={styles.iconBtn} onClick={openCart} aria-label={cartLabel}>
              <ShoppingBag size={24} strokeWidth={2} aria-hidden="true" />
              {/* key={totalItems} remounts the badge so the pop animation replays on each change */}
              {totalItems > 0 && <span key={totalItems} className={styles.badge}>{totalItems}</span>}
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.burger}`}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={26} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Pages other than home reserve the space the fixed header takes up; the home hero sits underneath it. */}
      {!isHome && <div className={styles.spacer} aria-hidden="true" />}

      {/* ---------- Mobile slide-in panel ---------- */}
      <div className={`${styles.overlay} ${menuOpen ? styles.overlayOpen : ""}`} onClick={closeMenu} aria-hidden="true" />
      <aside
        id="mobile-menu"
        ref={panelRef}
        className={`${styles.panel} ${menuOpen ? styles.panelOpen : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!menuOpen}
      >
        <div className={styles.panelHead}>
          <span className={styles.panelTitle}>Menu</span>
          <button ref={closeBtnRef} type="button" className={styles.iconBtnDark} onClick={closeMenu} aria-label="Close menu">
            <X size={26} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.panelNav} aria-label="Mobile">
          {nav.map((item) =>
            item.children ? (
              <div key={item.label}>
                <button
                  type="button"
                  className={`${styles.row} ${isActive(item.href, true) ? styles.rowActive : ""}`}
                  aria-expanded={mobileCats}
                  onClick={() => setMobileCats((o) => !o)}
                >
                  {item.label}
                  <ChevronDown size={22} strokeWidth={2} className={`${styles.chevron} ${mobileCats ? styles.chevronOpen : ""}`} aria-hidden="true" />
                </button>
                <div className={`${styles.accordion} ${mobileCats ? styles.accordionOpen : ""}`}>
                  <ul className={styles.accordionInner}>
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} className={styles.subRow} tabIndex={mobileCats ? 0 : -1}>{c.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link key={item.href} href={item.href} className={`${styles.row} ${isActive(item.href) ? styles.rowActive : ""}`}>
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className={styles.panelFoot}>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <FaWhatsapp size={22} aria-hidden="true" /> WhatsApp us
            </a>
          )}
          {tel && (
            <a href={tel} className="btn btn-primary">
              <Phone size={20} strokeWidth={2} aria-hidden="true" /> Call us
            </a>
          )}
        </div>
      </aside>
    </>
  );
}
