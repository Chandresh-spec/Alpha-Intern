import Link from "next/link";
import { Icon } from "./Icons";

export function Progress({ value, size = "md", tone = "blue", label }) {
  return (
    <div
      className={`bar bar-${size} bar-${tone}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span style={{ width: `${value}%` }} />
    </div>
  );
}

export function Crumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((it, i) => (
        <span key={i} className="crumb">
          {i > 0 && <Icon name="chevron" size={14} className="crumb-sep" />}
          {it.href ? <Link href={it.href}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function Status({ complete, total }) {
  if (total > 0 && complete === total) return <span className="status status-done"><Icon name="check" size={13} strokeWidth={2.25} /> Completed</span>;
  if (complete > 0) return <span className="status status-progress">In progress</span>;
  return <span className="status status-idle">Not started</span>;
}

export function Level({ level }) {
  if (!level) return null;
  return <span className={`level level-${level.toLowerCase()}`}>{level}</span>;
}

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
