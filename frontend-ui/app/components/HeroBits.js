"use client";
// Small interactive bits for the landing hero: stickers you can drag, and the "try a sheet" button.
import { useRef } from "react";
import Link from "next/link";
import { useStore } from "../lib/store";

export function DragSticker({ className, children }) {
  const ref = useRef(null);
  const pos = useRef({ x: 0, y: 0, sx: 0, sy: 0 });

  const down = (e) => {
    const p = pos.current;
    p.sx = e.clientX - p.x;
    p.sy = e.clientY - p.y;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("is-dragging");
  };
  const move = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const p = pos.current;
    p.x = e.clientX - p.sx;
    p.y = e.clientY - p.sy;
    ref.current.style.translate = `${p.x}px ${p.y}px`;
  };
  const up = (e) => e.currentTarget.classList.remove("is-dragging");

  return (
    <span ref={ref} className={`sticker drag-sticker ${className}`} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
      {children}
    </span>
  );
}

const SHEET = "/subjects/dsa/two-pointers";

// Signed-in students go straight to the sheet. Everyone else gets the sample account,
// so a visitor's click never replaces someone's real progress.
export function TrySheetLink() {
  const s = useStore();
  const href = s?.account ? SHEET : `/demo?to=${SHEET}`;
  return (
    <Link href={href} className="btn btn-outline btn-lg">
      Try a sheet first
    </Link>
  );
}
