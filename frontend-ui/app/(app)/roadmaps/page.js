"use client";
import Link from "next/link";
import { Icon } from "../../components/Icons";
import { Progress } from "../../components/ui";
import { ROADMAPS, getSubject } from "../../data/catalog";
import { useStore } from "../../lib/store";
import { formatHours, roadmapState } from "../../lib/derive";
import PathMap from "./PathMap";

export default function RoadmapsPage() {
  const s = useStore();
  if (!s) return null;
  const paths = ROADMAPS.map((rm) => ({ rm, st: roadmapState(rm, s.done) }));
  const active = paths
    .filter(({ st }) => st.items.complete > 0 && st.current !== -1)
    .sort((a, b) => b.st.items.complete / b.st.items.total - a.st.items.complete / a.st.items.total)[0];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Roadmaps</h1>
          <p className="muted">Pick one and work through it module by module. Every module is a few sheets you already know how to use.</p>
        </div>
      </header>

      {active && (
        <section className="card path-resume" aria-label="Continue where you left off">
          <div className="path-resume-main">
            <span className="eyebrow">You&apos;re on</span>
            <h2>{active.rm.title}</h2>
            <p className="muted small">
              Module {active.st.current + 1} of {active.rm.steps.length}: {active.st.steps[active.st.current].title}
            </p>
            <PathMap steps={active.st.steps} current={active.st.current} size="md" />
          </div>
          <div className="path-resume-next">
            <span className="muted small">Next sheet</span>
            <b>{active.st.nextSheet.title}</b>
            <Link className="btn btn-primary" href={`/subjects/${active.st.nextSheet.subjectId}/${active.st.nextSheet.id}`}>
              Continue <Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>
      )}

      <div className="path-grid">
        {paths.map(({ rm, st }) => {
          const subjects = [...new Set(st.sheets.map((sh) => sh.subjectId))].map((id) => getSubject(id).code);
          const state = st.current === -1 ? "done" : st.items.complete > 0 ? "progress" : "new";
          return (
            <Link key={rm.id} href={`/roadmaps/${rm.id}`} className="card path-card">
              <div className="path-card-banner">
                <div className="path-card-codes">
                  {subjects.map((c) => <span key={c} className="code-badge code-badge-sm">{c}</span>)}
                </div>
                <PathMap steps={st.steps} current={st.current} size="md" />
              </div>
              <div className="path-card-body">
                <div className="path-card-tags">
                  <span className="path-level">{rm.level}</span>
                  {state === "progress" && <span className="path-enrolled">In progress</span>}
                  {state === "done" && <span className="path-enrolled path-enrolled-done"><Icon name="check" size={13} strokeWidth={2.4} /> Completed</span>}
                </div>
                <h2>{rm.title}</h2>
                <p className="muted">{rm.description}</p>
                <ul className="path-meta">
                  <li><Icon name="layers" size={15} /> {rm.steps.length} modules</li>
                  <li><Icon name="book" size={15} /> {st.sheets.length} sheets</li>
                  <li><Icon name="clock" size={15} /> about {formatHours(st.minutes)}</li>
                </ul>
              </div>
              <div className="path-card-foot">
                <div className="path-card-progress">
                  <Progress value={st.pct} size="sm" tone={state === "done" ? "green" : "blue"} label={`${rm.title} progress`} />
                  <span className="small muted">{st.stepsDone}/{rm.steps.length} modules</span>
                </div>
                <span className="path-card-cta">
                  {state === "done" ? "Review" : state === "progress" ? "Continue" : "Start"} <Icon name="chevron" size={16} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
