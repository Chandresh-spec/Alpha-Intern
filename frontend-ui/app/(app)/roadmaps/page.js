"use client";
import Link from "next/link";
import { Icon } from "../../components/Icons";
import { ROADMAPS } from "../../data/catalog";
import { ROADMAP_TONE } from "../../data/flavor";
import { useStore } from "../../lib/store";
import { formatHours, isRoadmapStarted, isSheetDone, roadmapState } from "../../lib/derive";

/*
  One card per roadmap. Every square is a sheet, grouped by module,
  and the squares fill in as you finish sheets.
*/

// "Two pointers and sliding window" -> "Two pointers", "DSA: trees and graphs" -> "Trees"
const shortName = (title) => {
  const t = title.replace(/^DSA:\s*/i, "").split(/ and |,/)[0].trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export default function RoadmapsPage() {
  const s = useStore();
  if (!s) return null;

  const cards = ROADMAPS.map((rm) => {
    const st = roadmapState(rm, s.done);
    const state = st.current === -1 ? "done" : isRoadmapStarted(rm, s) ? "progress" : "new";
    return { rm, st, state, tone: ROADMAP_TONE[rm.id] };
  });
  // the roadmap you're furthest into gets the highlight
  const active = cards
    .filter((c) => c.state === "progress")
    .sort((a, b) => b.st.items.complete / b.st.items.total - a.st.items.complete / a.st.items.total)[0];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Roadmaps</h1>
          <p className="muted">Every square is a sheet. Fill them in, module by module.</p>
        </div>
      </header>

      <div className="rq-grid">
        {cards.map(({ rm, st, state, tone }) => {
          const isActive = active && active.rm.id === rm.id;
          const next = st.nextSheet;
          return (
            <Link
              key={rm.id}
              href={`/roadmaps/${rm.id}`}
              className={`rq-card${isActive ? " rq-active" : ""}`}
              style={{ "--tone": tone }}
            >
              <div className="rq-top">
                <span className="rq-level">{rm.level}</span>
                {isActive ? (
                  <span className="rq-on">on it</span>
                ) : (
                  <span className="rq-count">
                    {st.sheetsDone} / {st.sheets.length} sheets
                  </span>
                )}
              </div>
              <h2 className="rq-title">{rm.title}</h2>
              <p className="rq-desc">{rm.description}</p>

              <div className="rq-squares" aria-label={`${st.sheetsDone} of ${st.sheets.length} sheets done`}>
                {st.steps.map((step, i) => (
                  <div key={i} className={`rq-group${i === st.current ? " rq-here" : ""}`} title={step.title}>
                    <div className="rq-cells">
                      {step.sheetObjs.map((sh) => (
                        <i
                          key={sh.id}
                          className={isSheetDone(sh, s.done) ? "rq-f" : next && next.id === sh.id ? "rq-n" : ""}
                        />
                      ))}
                    </div>
                    <small>{shortName(step.title)}</small>
                  </div>
                ))}
              </div>

              <div className="rq-foot">
                <span className="rq-next">
                  {state === "done" ? (
                    <>All {st.sheets.length} sheets done</>
                  ) : state === "progress" && next ? (
                    <>
                      Next: <b>{next.title}</b>
                    </>
                  ) : (
                    <>~{formatHours(st.minutes)} total · {rm.steps.length} modules</>
                  )}
                </span>
                <span className={`rq-btn${isActive ? " rq-btn-main" : ""}`}>
                  {state === "done" ? "Review" : state === "progress" ? "Continue" : "Start"} <Icon name="arrow" size={15} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
