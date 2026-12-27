import Link from "next/link";
import { Logo } from "./Icons";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-row">
        <Link href="/" className="brand">
          <Logo size={22} />
          <span>Alpha Intern</span>
        </Link>
        <nav aria-label="Footer">
          <a href="/#subjects">Subjects</a>
          <a href="/#roadmaps">Roadmaps</a>
          <a href="/#faq">FAQ</a>
          <Link href="/login">Log in</Link>
        </nav>
        <span className="muted small">made by students who also had 40 tabs open. © 2026</span>
      </div>
    </footer>
  );
}
