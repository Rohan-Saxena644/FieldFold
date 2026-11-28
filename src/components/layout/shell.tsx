"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, BookOpen, ShieldCheck, Wifi, WifiOff } from "lucide-react";

export function BrandMark() {
  return (
    <svg
      viewBox="0 0 36 36"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
    >
      <path d="M5 5h26v9L18 31 5 18V5Z" fill="currentColor" />
      <path
        d="M12 12h13M12 19h7M12 12v13"
        stroke="var(--paper)"
        strokeWidth="2"
      />
      <path d="m22 21 9-7h-9v7Z" fill="var(--sage)" />
    </svg>
  );
}
const links = [
  { href: "/", label: "Overview", icon: BookOpen },
  { href: "/lab", label: "Inference Lab", icon: Activity },
  { href: "/privacy", label: "Settings & privacy", icon: ShieldCheck },
];
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="FieldFold overview">
          <BrandMark />
          <span>
            FieldFold<span className="brand-sub">THE REPAIR FIELD JOURNAL</span>
          </span>
        </Link>
        <div className="nav-caption mono">WORKBENCH</div>
        <nav aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="fold-line" />
          <p>
            Good observations.
            <br />
            Longer lives.
          </p>
          <span className="muted small">
            A private place to begin
            <br />
            understanding broken things.
          </span>
        </div>
        <div className="sidebar-bottom mono">
          <span className="version">FOUNDATION / 0.1</span>
          <span className="connection">
            {online === false ? <WifiOff size={14} /> : <Wifi size={14} />}{" "}
            {online === null
              ? "Checking network"
              : online
                ? "Browser online"
                : "Browser offline"}
          </span>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <span className="mono">
            FIELD NOTES /{" "}
            {pathname === "/lab"
              ? "INFERENCE LAB"
              : pathname === "/privacy"
                ? "PRIVACY"
                : "OVERVIEW"}
          </span>
          <span className="topbar-label">
            <ShieldCheck size={15} /> Private inputs stay on device
          </span>
        </header>
        <main id="main">{children}</main>
        <footer>
          FieldFold <span>Give broken things a second life.</span>
          <span className="mono">PHASE 1 · TECHNICAL FOUNDATION</span>
        </footer>
      </div>
    </div>
  );
}
