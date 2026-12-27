"use client";
// Opens the sample student account. /demo?to=/subjects/dsa/two-pointers lands on a given page.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { startDemo } from "../lib/store";

export default function DemoPage() {
  const router = useRouter();
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const to = q.get("to") || "/dashboard";
    startDemo({ banner: q.get("banner") !== "0" });
    router.replace(to.startsWith("/") && !to.startsWith("//") ? to : "/dashboard");
  }, [router]);
  return <div className="app-loading" />;
}
