import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container" style={{ padding: "120px 24px", textAlign: "center" }}>
      <h1 style={{ fontSize: 28 }}>Page not found</h1>
      <p className="muted" style={{ margin: "10px 0 24px" }}>This page doesn't exist or has been moved.</p>
      <Link href="/" className="btn btn-primary">Go to home</Link>
    </main>
  );
}
