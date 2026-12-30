"use client";
// The roadmaps drawn as metro lines that all end at one station: placement day.
// When the map scrolls into view the dim roads draw in, then a train runs along each road,
// filling it with the line's colour behind it and lighting up every stop it passes. Hover a roadmap in the key to see just its line.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getRoadmap } from "../data/catalog";

// Short station names, in the same order as each roadmap's steps.
const SHORT = {
  dsa: ["Arrays", "Two pointers", "Binary search", "Linked lists", "Trees", "Graphs", "Backtracking", "DP"],
  "core-cs": ["OOP", "DBMS & SQL", "Transactions", "Processes", "Memory", "Networking"],
  "system-design": ["Scalability", "Caching", "Data at scale", "Case study"],
};

const LINES = [
  { id: "dsa", color: "#3d7bfd", d: "M60 80 H 470 C 530 80 530 210 590 210 H 1030",
    at: [[60, 80], [190, 80], [320, 80], [450, 80], [590, 210], [700, 210], [810, 210], [920, 210]], above: 4 },
  { id: "core-cs", color: "#a78bfa", d: "M60 210 H 300 C 360 210 360 330 420 330 H 850 C 930 330 940 226 1030 214",
    at: [[60, 210], [190, 210], [420, 330], [545, 330], [670, 330], [795, 330]], above: 2 },
  { id: "system-design", color: "#2dd4bf", d: "M420 430 H 760 C 880 430 920 244 1030 218",
    at: [[420, 430], [530, 430], [640, 430], [750, 430]], above: 0 },
];

const RIDE = 5200; // ms for a train to reach placement day
const PAUSE = 2600; // ms at the station before the next ride
const END = { x: 1030, y: 214 };

export default function MetroMap() {
  const ref = useRef(null);
  const paths = useRef({});
  const trains = useRef({});
  const fills = useRef({});
  const [drawn, setDrawn] = useState(false);
  const [focus, setFocus] = useState(null);
  const [lit, setLit] = useState({}); // line id -> how many stops the train has passed
  const [arrived, setArrived] = useState(false);

  // Draw the lines when the map comes into view.
  useEffect(() => {
    const el = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // No motion: show every road fully coloured, every stop lit.
      LINES.forEach((l) => fills.current[l.id].setAttribute("stroke-dashoffset", "0"));
      setLit(Object.fromEntries(LINES.map((l) => [l.id, l.at.length])));
      setDrawn(true);
      return;
    }
    el.classList.add("metro-ready");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setDrawn(true); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Once drawn, run a train along every line, again and again, while the map is on screen.
  useEffect(() => {
    if (!drawn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    // How far along each path every stop sits, so a stop lights up when the train passes it.
    const stopAt = {};
    LINES.forEach((l) => {
      const p = paths.current[l.id];
      const total = p.getTotalLength();
      stopAt[l.id] = l.at.map(([x, y]) => {
        let best = 0;
        let bestD = Infinity;
        for (let s = 0; s <= 200; s++) {
          const pt = p.getPointAtLength((s / 200) * total);
          const dd = (pt.x - x) ** 2 + (pt.y - y) ** 2;
          if (dd < bestD) { bestD = dd; best = s / 200; }
        }
        return best;
      });
    });

    let raf;
    let wait;
    let start = null;
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0 });
    io.observe(el);

    const frame = (t) => {
      if (!onScreen) { start = null; raf = requestAnimationFrame(frame); return; }
      if (start === null) start = t;
      const k = Math.min(1, (t - start) / RIDE);
      const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const next = {};
      LINES.forEach((l) => {
        const p = paths.current[l.id];
        const pt = p.getPointAtLength(eased * p.getTotalLength());
        const tr = trains.current[l.id];
        tr.setAttribute("cx", pt.x);
        tr.setAttribute("cy", pt.y);
        fills.current[l.id].setAttribute("stroke-dashoffset", String(1 - eased));
        tr.style.opacity = k > 0.96 ? String(Math.max(0, (1 - k) / 0.04)) : "1";
        next[l.id] = stopAt[l.id].filter((s) => s <= eased + 0.005).length;
      });
      setLit((prev) => (LINES.every((l) => prev[l.id] === next[l.id]) ? prev : next));
      if (k < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        setArrived(true);
        wait = setTimeout(() => {
          setArrived(false);
          setLit({});
          LINES.forEach((l) => fills.current[l.id].setAttribute("stroke-dashoffset", "1"));
          start = null;
          raf = requestAnimationFrame(frame);
        }, PAUSE);
      }
    };
    wait = setTimeout(() => { raf = requestAnimationFrame(frame); }, 2300); // after the lines finish drawing
    return () => { cancelAnimationFrame(raf); clearTimeout(wait); io.disconnect(); };
  }, [drawn]);

  const keyItems = [
    ...LINES.map((l) => ({ id: l.id, color: l.color })),
    { id: "placement", color: "#f2a65a", all: true },
  ];

  return (
    <div ref={ref} className={`metro${drawn ? " is-drawn" : ""}${focus && focus !== "placement" ? " has-focus" : ""}`}>
      <p className="metro-cap">every line ends at placement day</p>
      <div className="metro-scroll">
        <svg viewBox="0 0 1100 480" role="img" aria-label="Metro map: the DSA, Core CS and System Design roadmaps all end at placement day">
          {LINES.map((l, li) => (
            <g key={l.id} className={`metro-line${focus === l.id ? " is-hi" : ""}`} style={{ "--d": `${li * 0.25}s` }}>
              <path ref={(n) => { paths.current[l.id] = n; }} className="metro-path" d={l.d} stroke={l.color} pathLength="1" />
              <path
                ref={(n) => { fills.current[l.id] = n; }}
                className="metro-fill"
                d={l.d}
                stroke={l.color}
                pathLength="1"
                strokeDasharray="1 1"
                strokeDashoffset="1"
              />
              {l.at.map(([x, y], i) => (
                <g key={i} className={`metro-stop${i < (lit[l.id] || 0) ? " is-lit" : ""}`} style={{ "--c": l.color }}>
                  <circle cx={x} cy={y} r="10" stroke={l.color} />
                  <text x={x} y={i < l.above ? y - 24 : y + 34} textAnchor={x < 80 ? "start" : "middle"} dx={x < 80 ? -8 : 0}>
                    {SHORT[l.id][i]}
                  </text>
                </g>
              ))}
              <circle ref={(n) => { trains.current[l.id] = n; }} className="metro-train" r="8" cx="-40" cy="-40" stroke={l.color} />
            </g>
          ))}
          <g className={`metro-end${arrived ? " is-arrived" : ""}`}>
            <circle cx={END.x} cy={END.y} r="22" className="metro-end-ring" />
            <circle cx={END.x} cy={END.y} r="22" />
            <circle cx={END.x} cy={END.y} r="10" className="metro-end-hole" />
            <text x={END.x} y={END.y - 42} textAnchor="middle">placement day</text>
          </g>
        </svg>
      </div>
      <div className="metro-key" onMouseLeave={() => setFocus(null)}>
        {keyItems.map((k) => {
          const rm = getRoadmap(k.id);
          return (
            <Link
              key={k.id}
              href={`/roadmaps/${k.id}`}
              className={`metro-key-item${k.all ? " is-all" : ""}`}
              onMouseEnter={() => setFocus(k.id)}
              onFocus={() => setFocus(k.id)}
              onBlur={() => setFocus(null)}
            >
              <i style={{ background: k.color }} />
              <span>
                <b>{k.all ? "Complete placement" : rm.title.replace(" Roadmap", "")}</b>
                <small>{k.all ? `all three lines · ${rm.steps.length} steps` : `${rm.steps.length} stops`}</small>
              </span>
              <em aria-hidden="true">&rarr;</em>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
