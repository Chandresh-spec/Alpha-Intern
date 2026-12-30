"use client";
// A search box that types out what students actually google, and answers each one
// with the roadmap or subject that covers it.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const QA = [
  ["how to start dsa from zero", "DSA Roadmap", "8 steps, starts at arrays and hashing", "/roadmaps/dsa", "D"],
  ["os important questions for placements", "Operating Systems", "processes, memory, concurrency: all on sheets", "/subjects/os", "O"],
  ["dbms or os which first", "Core CS Roadmap", "OOP, then DBMS, then OS, then networks", "/roadmaps/core-cs", "C"],
  ["is 4 months enough for placements", "Complete Placement Roadmap", "yes, if you finish a sheet or two a week", "/roadmaps/placement", "P"],
  ["system design for freshers", "System Design Roadmap", "4 steps, the basics they actually ask", "/roadmaps/system-design", "S"],
];

const TYPE = 45; // ms per letter
const SHOW = 3000; // ms an answer stays up

export default function SearchTyping() {
  const [qi, setQi] = useState(0);
  const [typed, setTyped] = useState(QA[0][0]);
  const [shown, setShown] = useState(true);
  const box = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timers = [];
    let running = false;
    let i = 0;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const run = () => {
      const q = QA[i][0];
      setQi(i);
      setShown(false);
      setTyped("");
      for (let k = 1; k <= q.length; k++) timers.push(setTimeout(() => setTyped(q.slice(0, k)), k * TYPE));
      timers.push(setTimeout(() => setShown(true), q.length * TYPE + 250));
      timers.push(setTimeout(() => { i = (i + 1) % QA.length; run(); }, q.length * TYPE + 250 + SHOW));
    };
    // Only type while the box is on screen.
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; run(); }
      if (!e.isIntersecting && running) { running = false; clear(); }
    }, { threshold: 0.4 });
    io.observe(box.current);
    return () => { io.disconnect(); clear(); };
  }, []);

  const [, title, sub, href, letter] = QA[qi];

  return (
    <div className="gsearch" ref={box}>
      <div className="gsearch-bar">
        <span className="gsearch-icon" aria-hidden="true">⌕</span>
        <span className="gsearch-q">{typed}</span>
        <span className="gsearch-caret" aria-hidden="true" />
      </div>
      <Link href={href} className={`gsearch-ans${shown ? " show" : ""}`}>
        <span className="gsearch-ico" aria-hidden="true">{letter}</span>
        <span className="gsearch-txt">
          <b>{title}</b>
          <span>{sub}</span>
        </span>
        <span className="gsearch-go">Open &rarr;</span>
      </Link>
    </div>
  );
}
