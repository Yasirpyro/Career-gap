import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  FileText,
  House,
  FolderOpen,
  Menu,
  UserRound,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { ProfileDataSync } from "./profile-data-sync";
import styles from "./screens.module.css";

export function SiteShell({
  children,
  active,
}: {
  children: React.ReactNode;
  active: "home" | "analyze" | "report" | "reports" | "profile" | "legal";
}) {
  const links = [
    { href: "/", label: "Overview", key: "home", icon: House },
    { href: "/analyze", label: "Your fit", key: "analyze", icon: FileText },
    {
      href: "/report",
      label: "Sample report",
      key: "report",
      icon: ChartNoAxesCombined,
    },
    {
      href: "/profile",
      label: "Skill profile",
      key: "profile",
      icon: ChartNoAxesCombined,
    },
    {
      href: "/reports",
      label: "Saved reports",
      key: "reports",
      icon: FolderOpen,
    },
  ];
  const navigationLinks = links.map((link) => (
    <Link
      key={link.key}
      href={link.href}
      aria-current={active === link.key ? "page" : undefined}
    >
      {link.label}
    </Link>
  ));
  return (
    <div className={`page-shell ${styles.shell}`}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="GapLoom home">
          <span className={styles.brandMark}>
            <BrandMark />
          </span>
          <span>
            GapLoom<span className={styles.brandDot}>.</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className={styles.navigation}>
          {navigationLinks}
        </nav>
        <details key={active} className={styles.mobileNavigation}>
          <summary>
            <Menu size={18} aria-hidden="true" /> Menu
          </summary>
          <nav aria-label="Main navigation">{navigationLinks}</nav>
        </details>
        <Link
          href="/analyze"
          className={`pill-button pill-secondary ${styles.headerAction}`}
        >
          Get started <ArrowUpRight size={16} />
        </Link>
      </header>
      <div className={styles.body}>
        <aside className={styles.rail} aria-label="Quick navigation">
          {links
            .filter((link) => link.key !== "profile")
            .map((link) => (
              <Link
                key={link.key}
                href={link.href}
                aria-label={link.label}
                aria-current={active === link.key ? "page" : undefined}
              >
                <link.icon size={19} strokeWidth={1.7} />
              </Link>
            ))}
          <Link
            href="/profile"
            className={styles.profileShortcut}
            aria-label="Skill profile"
            title="Skill profile"
            aria-current={active === "profile" ? "page" : undefined}
          >
            <UserRound size={20} strokeWidth={1.7} />
          </Link>
        </aside>
        <main id="main" className={styles.main}>
          <ProfileDataSync />
          {children}
        </main>
      </div>
      <footer className={styles.footer}>
        <nav aria-label="Legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </footer>
    </div>
  );
}
