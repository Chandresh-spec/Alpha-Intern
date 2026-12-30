"use client";
// One open spiral notebook: a student's week on the left, today's sheet on the right.
// Today's list ticks itself off one line at a time, then starts over.
import { useEffect, useState } from "react";

// Last 10 weeks, Monday to Sunday down each column. 0 = nothing, 3 = a lot.
const HEAT = "0120310012103120130020130120310102302101310120023112301030120213012300";

const TODAY = [
  ["watch the video"],
  ["Valid Palindrome"],
  ["3Sum"],
  ["Container With Most Water"],
  ["Trapping Rain Water", "hard!"],
];

// Before the script runs (and for anyone with reduced motion): the first three are done.
const STATIC_DONE = 3;
const STEP = 1100; // ms between ticks
const HOLD = 3200; // ms the finished list stays up before it resets

function Box({ done }) {
  return (
    <span className={`np-box${done ? " done" : ""}`} aria-hidden="true">
      <i>✓</i>
    </span>
  );
}

export default function NotebookPages() {
  const [ticked, setTicked] = useState(STATIC_DONE);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    let t;
    setLive(true);
    setTicked(0);
    const next = () => {
      n += 1;
      setTicked(n);
      if (n < TODAY.length) t = setTimeout(next, STEP);
      else
        t = setTimeout(() => {
          n = 0;
          setTicked(0);
          t = setTimeout(next, 900);
        }, HOLD);
    };
    t = setTimeout(next, 900);
    return () => clearTimeout(t);
  }, []);

  const all = ticked === TODAY.length;

  return (
    <div className={`nb${live ? " nb-live" : ""}`} aria-label="A student's notebook: this week's plan and today's sheet">
      <div className="nb-spread">
        <section className="nb-page">
          <h3>This week</h3>
          <ul className="np-week">
            <li className="did"><b>Mon</b><s>arrays + hashing</s> ✓</li>
            <li className="did"><b>Tue</b><s>two pointers</s> ✓</li>
            <li><b>Wed</b>college fest, skip :)</li>
            <li><b>Thu</b>binary search</li>
            <li><b>Fri</b>OS: processes</li>
            <li><b>Sat</b>mock test (eek)</li>
            <li><b>Sun</b>revise + rest</li>
          </ul>
          <p className="np-aside">
            placements: <span className="np-circled">Aug 2027</span>
          </p>
        </section>

        <div className="nb-spiral" aria-hidden="true" />

        <section className="nb-page nb-today">
          <h3>Today: two pointers</h3>
          <ul className="np-list">
            {TODAY.map(([title, note], i) => {
              const done = i < ticked;
              return (
                <li key={title} className={done ? "did" : undefined}>
                  <Box done={done} />
                  <span className="np-strike">{title}</span>
                  {note && <em>{note}</em>}
                </li>
              );
            })}
          </ul>
          <p className="np-aside blue">tick only what you actually solved</p>
          <span className={`np-nice${all ? " show" : ""}`} aria-hidden="true">nice.</span>
        </section>
      </div>

      <div className="nb-sticky">
        <b>days I showed up</b>
        <div className="np-heat" aria-hidden="true">
          {HEAT.padEnd(70, "0").slice(0, 70).split("").map((c, i) => (
            <span key={i} className={`h${c}`} />
          ))}
        </div>
        <span>18 this month, not bad for exams</span>
      </div>
    </div>
  );
}
