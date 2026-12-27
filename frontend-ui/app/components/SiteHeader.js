"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, Logo } from "./Icons";

const LINKS = [
  ["Subjects", "/#subjects"],
  ["Roadmaps", "/#roadmaps"],
  ["FAQ", "/#faq"],
];

// Bottom tab bar on phones. The section you're reading lifts into the raised circle.
const TABS = [
  ["Home", "top", "home"],
  ["Subjects", "subjects", "book"],
  ["Roadmaps", "roadmaps", "map"],
  ["FAQ", "faq", "help"],
];

function useCurrentSection() {
  const [current, setCurrent] = useState("top");
  useEffect(() => {
    const ids = TABS.slice(1).map(([, id]) => id);
    const update = () => {
      const line = window.innerHeight * 0.4;
      let found = "top";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) found = id;
      }
      setCurrent(found);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return current;
}

export default function SiteHeader() {
  const current = useCurrentSection();
  return (
    <>
      <header className="site-header">
        <div className="container site-header-row">
          <Link href="/" className="brand" aria-label="Alpha Intern home">
            <Logo size={26} />
            <span>Alpha Intern</span>
          </Link>
          <nav className="site-nav" aria-label="Main">
            {LINKS.map(([l, h]) => (
              <a key={h} href={h}>{l}</a>
            ))}
          </nav>
          <div className="site-actions">
            <Link href="/login" className="site-login">Log in</Link>
            <Link href="/signup" className="btn btn-primary btn-sm">Sign up</Link>
          </div>
        </div>
      </header>
      <nav className="tabbar tabbar-site" aria-label="Sections">
        {TABS.map(([label, id, icon]) => {
          const active = current === id;
          return (
            <a key={id} href={id === "top" ? "#" : `#${id}`} className={`tab ${active ? "active" : ""}`} aria-current={active ? "location" : undefined}
              onClick={id === "top" ? (e) => { e.preventDefault(); window.scrollTo(0, 0); } : undefined}>
              <span className="tab-icon"><Icon name={icon} size={active ? 26 : 24} strokeWidth={active ? 2.1 : 1.8} /></span>
              <span className="tab-label">{label}</span>
            </a>
          );
        })}
        <Link href="/login" className="tab">
          <span className="tab-icon"><Icon name="user" size={24} strokeWidth={1.8} /></span>
          <span className="tab-label">Log in</span>
        </Link>
      </nav>
    </>
  );
}
