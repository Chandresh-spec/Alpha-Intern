/** Where to go after logging in or signing up: the page the student was heading to, else the dashboard. */
export function afterAuth() {
  const next = new URLSearchParams(window.location.search).get("next") || "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

/** Keeps ?next= on the link between login and signup. */
export function withNext(href) {
  if (typeof window === "undefined") return href;
  const next = new URLSearchParams(window.location.search).get("next");
  return next ? `${href}?next=${encodeURIComponent(next)}` : href;
}
