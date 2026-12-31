"use client";
import Link from "next/link";
import { Icon } from "../../components/Icons";
import { ROADMAPS } from "../../data/catalog";
import { ROADMAP_TONE } from "../../data/flavor";
import { useStore } from "../../lib/store";
import { formatHours, isRoadmapStarted, isSheetDone, roadmapState } from "../../lib/derive";

/*
  One card per roadmap. The route is written out by hand with coloured arrows, so a card
  looks complete before you start; finished modules get crossed off.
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
  // brand new: nothing started anywhere, so point them at DSA instead of four empty grids
  const fresh = cards.every((c) => c.state === "new");
  const pick = fresh ? cards.find((c) => c.rm.id === "dsa") : null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Roadmaps</h1>
          <p className="muted">Pick a route. Clear it one module at a time.</p>
        </div>
      </header>

      {fresh && pick && (
        <section className="rq-welcome" style={{ "--tone": pick.tone }}>
          <div>
            <p className="rq-welcome-hand">new here? don&apos;t overthink it.</p>
            <h2>Start with DSA. One sheet today, that&apos;s it.</h2>
            <p className="muted">
              Your first stop is <b>{pick.st.nextSheet?.title || "Arrays"}</b>. Finish it and cross it off. The other
              roadmaps will wait.
            </p>
          </div>
          <Link href={`/roadmaps/${pick.rm.id}`} className="btn btn-primary">
            Start DSA <Icon name="arrow" size={15} />
          </Link>
        </section>
      )}

      <div className="rq-grid">
        {cards.map(({ rm, st, state, tone }) => {
          const isActive = active && active.rm.id === rm.id;
          const isPick = pick && pick.rm.id === rm.id;
          const next = st.nextSheet;
          return (
            <Link
              key={rm.id}
              href={`/roadmaps/${rm.id}`}
              className={`rq-card${isActive ? " rq-active" : ""}${isPick ? " rq-pick" : ""}${state === "new" ? " rq-new" : ""}`}
              style={{ "--tone": tone }}
            >
              <div className="rq-top">
                <span className="rq-level">{rm.level}</span>
                {isActive ? (
                  <span className="rq-on">on it</span>
                ) : isPick ? (
                  <span className="rq-on">start here</span>
                ) : state === "new" ? (
                  <span className="rq-count">{st.sheets.length} sheets</span>
                ) : (
                  <span className="rq-count">
                    {st.sheetsDone} / {st.sheets.length} sheets
                  </span>
                )}
              </div>
              <h2 className="rq-title">{rm.title}</h2>
              <p className="rq-desc">{rm.description}</p>

              {/* the next few stops on the route, handwritten; the rest folds into "+N more" */}
              {(() => {
                const from = Math.max(0, st.current === -1 ? st.steps.length - 4 : st.current - 1);
                const shown = st.steps.slice(from, from + 4);
                const more = st.steps.length - from - shown.length;
                return (
                  <p className="rq-route" aria-label={`${st.sheetsDone} of ${st.sheets.length} sheets done`}>
                    {shown.map((step, k) => {
                      const i = from + k;
                      const done = step.sheetObjs.every((sh) => isSheetDone(sh, s.done));
                      return (
                        <span key={i} className="rq-stop">
                          {k > 0 && <i aria-hidden="true">&rarr;</i>}
                          <span className={done ? "is-done" : i === st.current ? "is-here" : ""} title={step.title}>
                            {shortName(step.title).toLowerCase()}
                          </span>
                        </span>
                      );
                    })}
                    {more > 0 && <em>+{more} more</em>}
                  </p>
                );
              })()}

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
                <span className={`rq-btn${isActive || isPick ? " rq-btn-main" : ""}`}>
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
