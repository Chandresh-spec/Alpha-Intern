"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, Logo } from "../components/Icons";
import { logOut, useStore } from "../lib/store";
import { initials } from "../components/ui";

const NAV = [
  ["Dashboard", "/dashboard", "grid"],
  ["Subjects", "/subjects", "book"],
  ["Roadmaps", "/roadmaps", "map"],
  ["Profile", "/profile", "user"],
];

export default function AppLayout({ children }) {
  const s = useStore();
  const router = useRouter();
  const path = usePathname();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (s && !s.loggedIn) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [s, router, path]);
  useEffect(() => setMenu(false), [path]);

  if (!s || !s.loggedIn) return <div className="app-loading" aria-busy="true" />;

  const out = () => {
    logOut();
    router.push("/");
  };

  return (
    <div className="app">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link href="/dashboard" className="brand">
          <Logo />
          <span>Alpha Intern</span>
        </Link>
        <nav className="side-nav" aria-label="App">
          {NAV.map(([label, href, icon]) => {
            const active = path === href || path.startsWith(href + "/");
            return (
              <Link key={href} href={href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
                <Icon name={icon} size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="side-user">
          <Link href="/profile" className="side-user-link">
            <span className="avatar">{initials(s.account.name)}</span>
            <span className="side-user-text">
              <b>{s.account.name}</b>
              <span>{s.account.email}</span>
            </span>
          </Link>
          <button className="icon-btn" onClick={out} aria-label="Log out" title="Log out">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <div className="app-main">
        <header className="app-top">
          <Link href="/dashboard" className="brand">
            <Logo size={24} />
            <span>Alpha Intern</span>
          </Link>
          <Link href="/profile" className="avatar avatar-sm" aria-label="Profile">{initials(s.account.name)}</Link>
        </header>
        {s.account.demo && (
          <div className="demo-banner">
            You're viewing a sample student account. <Link href="/signup">Create your own account</Link>
          </div>
        )}
        <main className="app-content">{children}</main>
      </div>
      <TabBar path={path} />
    </div>
  );
}

/* Bottom tab bar for phones. The section you're on lifts up into a round button. */
const TABS = [
  ["Home", "/dashboard", "home"],
  ["Subjects", "/subjects", "book"],
  ["Roadmaps", "/roadmaps", "map"],
  ["Profile", "/profile", "user"],
];

function TabBar({ path }) {
  return (
    <nav className="tabbar" aria-label="App">
      {TABS.map(([label, href, icon]) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href} className={`tab ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
            <span className="tab-icon"><Icon name={icon} size={active ? 26 : 24} strokeWidth={active ? 2.1 : 1.8} /></span>
            <span className="tab-label">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
