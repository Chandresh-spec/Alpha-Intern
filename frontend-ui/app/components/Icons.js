// Line icons (24px grid, 1.75 stroke). Decorative unless a label is passed.
const PATHS = {
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01",
  home: "M3 11 12 3.5 21 11M5.5 9v11h5v-6h3v6h5V9",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5",
  map: "M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5zM9 4v13M15 6.5v13",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  logout: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4",
  play: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.5v7l6-3.5z",
  code: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14",
  docs: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  pdf: "M7 3h7l5 5v13H7zM14 3v5h5M9.5 16.5h1.25a1.25 1.25 0 0 0 0-2.5H9.5v4M14 14v4h.75a2 2 0 0 0 0-4z",
  link: "M10 14a4.5 4.5 0 0 0 6.4.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2",
  check: "M5 12.5l4.5 4.5L19 7.5",
  chevron: "M9 6l6 6-6 6",
  chevronDown: "M6 9l6 6 6-6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  layers: "M12 3 3 8l9 5 9-5zM3 13l9 5 9-5",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  shield: "M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6zM9 12l2 2 4-4",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  phone: "M7 3h10v18H7zM11 18h2",
  award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.6 13.9 7 22l5-3 5 3-1.6-8.1",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
};

export function Icon({ name, size = 18, label, className, strokeWidth = 1.75 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export const TYPE_ICON = { problem: "code", video: "play", docs: "docs", pdf: "pdf", link: "link" };

// The name: the AI mark (a blue A sharing its right leg with an i) plus the wordmark,
// "alpha" in bold, "intern" in the serif italic, and a blue full stop.
export function Wordmark() {
  return (
    <span className="wordmark">
      <Logo size={30} />
      <span className="wordmark-txt">
        alpha<em>intern</em><i aria-hidden="true">.</i>
      </span>
    </span>
  );
}

export function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="logo-mark">
      <circle cx="50" cy="50" r="47" fill="#06101f" stroke="#2a2a30" strokeWidth="3" />
      <g fill="#2f8cf0" transform="translate(10 2.5)">
        <polygon points="15,72 29,72 53,36 44,36" />
        <polygon points="33,58 53,58 53,66 28,66" />
        <rect x="53" y="36" width="12" height="36" />
        <rect x="54" y="23" width="11" height="11" />
      </g>
    </svg>
  );
}
