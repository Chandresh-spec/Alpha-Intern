import Link from "next/link";
import { Logo } from "./Icons";

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth-form-side">
        <Link href="/" className="brand">
          <Logo size={26} />
          <span>Alpha Intern</span>
        </Link>
        <div className="auth-box">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
        <span className="muted small">© 2026 Alpha Intern</span>
      </div>
      <aside className="auth-side">
        <div className="auth-side-inner">
          <h2>Everything for a topic, on one sheet.</h2>
          <p className="muted">Watch, solve, tick it off. Then move to the next one.</p>
          <figure className="shot auth-shot">
            <img src="/screens/sheet.png" alt="A learning sheet in Alpha Intern" width="1200" height="1128" />
          </figure>
        </div>
      </aside>
    </div>
  );
}
