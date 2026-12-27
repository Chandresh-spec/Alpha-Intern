"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "../../../components/Icons";
import { Crumbs, Progress, Status, initials } from "../../../components/ui";
import { getRoadmap, getSubject } from "../../../data/catalog";
import { startRoadmap, useStore } from "../../../lib/store";
import { formatHours, isRoadmapStarted, roadmapState, sheetMinutes, sheetProgress } from "../../../lib/derive";
import PathMap from "../PathMap";
import Road from "./Road";

function Ring({ pct }) {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
      <circle cx="40" cy="40" r={r} className="ring-track" />
      <circle cx="40" cy="40" r={r} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 40 40)" />
      <text x="40" y="45" textAnchor="middle" className="ring-text">{pct}%</text>
    </svg>
  );
}

const sheetHref = (sh) => `/subjects/${sh.subjectId}/${sh.id}`;

function Sheets({ sheets, done }) {
  return (
    <ul className="rooms">
      {sheets.map((sh) => {
        const p = sheetProgress(sh, done);
        const rs = p.pct === 100 ? "done" : p.complete > 0 ? "progress" : "todo";
        return (
          <li key={sh.id}>
            <Link href={sheetHref(sh)} className={`room room-is-${rs}`}>
              <span className="room-icon" aria-hidden="true">
                {rs === "done" ? <Icon name="check" size={14} strokeWidth={2.6} /> : <Icon name="book" size={14} />}
              </span>
              <span className="room-main">
                <b>{sh.title}</b>
                <span className="room-sub">
                  <span className="code-badge code-badge-sm">{getSubject(sh.subjectId).code}</span>
                  <span>{p.total} items</span>
                  <span>{formatHours(sheetMinutes(sh))}</span>
                </span>
              </span>
              <span className="room-progress">
                <Progress value={p.pct} size="sm" tone={rs === "done" ? "green" : "blue"} label={`${sh.title} progress`} />
                <span className="small muted">{p.pct}%</span>
              </span>
              <span className="room-cta">{rs === "done" ? "Review" : rs === "progress" ? "Continue" : "Start"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ModuleList({ st, done, cur }) {
  return (
    <ol className="modules" aria-label="Modules">
      {st.steps.map((step, i) => {
        const state = step.isDone ? "done" : i === cur ? "current" : "todo";
        const mins = step.sheetObjs.reduce((a, sh) => a + sheetMinutes(sh), 0);
        return (
          <li key={i} className={`module module-${state}`}>
            <div className="module-marker" aria-hidden="true">
              {step.isDone ? <Icon name="check" size={16} strokeWidth={2.5} /> : i + 1}
            </div>
            <details className="card module-card" open={state === "current"}>
              <summary>
                <div className="module-head">
                  <span className="muted small">
                    Module {i + 1}
                    {state === "current" && <span className="next-tag">You&apos;re here</span>}
                  </span>
                  <h2>{step.title}</h2>
                  <p className="muted small">{step.about}</p>
                </div>
                <div className="module-side">
                  <Status complete={step.complete} total={step.total} />
                  <span className="muted small">{step.sheetsDone}/{step.sheetObjs.length} sheets, {formatHours(mins)}</span>
                </div>
                <Icon name="chevronDown" size={18} className="module-chevron" />
              </summary>
              <Sheets sheets={step.sheetObjs} done={done} />
            </details>
          </li>
        );
      })}
    </ol>
  );
}

export default function RoadmapView({ id }) {
  const s = useStore();
  const rm = getRoadmap(id);
  const [view, setView] = useState("road");
  const [picked, setPicked] = useState(null);
  const panelRef = useRef(null);
  if (!s) return null;

  const st = roadmapState(rm, s.done);
  st.steps.forEach((step) => (step.sheetsDone = step.sheetObjs.filter((sh) => sheetProgress(sh, s.done).pct === 100).length));
  const finished = st.current === -1;
  const cur = finished ? rm.steps.length : st.current;
  const started = isRoadmapStarted(rm, s);
  const sel = picked ?? Math.min(cur, rm.steps.length - 1);
  const step = st.steps[sel];
  const selState = sel < cur ? "done" : sel === cur ? "current" : "ahead";

  const select = (i) => {
    setPicked(i);
    if (window.innerWidth < 1100) panelRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="page">
      <Crumbs items={[{ label: "Roadmaps", href: "/roadmaps" }, { label: rm.title }]} />

      <header className="card path-hero">
        <div className="path-hero-main">
          <div className="path-card-tags">
            <span className="eyebrow">Roadmap</span>
            <span className="path-level">{rm.level}</span>
            {started && !finished && <span className="path-enrolled">Started</span>}
          </div>
          <h1>{rm.title}</h1>
          <p className="muted">{rm.description}</p>
          <ul className="path-meta">
            <li><Icon name="layers" size={15} /> {rm.steps.length} modules</li>
            <li><Icon name="book" size={15} /> {st.sheets.length} sheets</li>
            <li><Icon name="target" size={15} /> {st.items.total} items</li>
            <li><Icon name="clock" size={15} /> about {formatHours(st.minutes)}</li>
          </ul>
          <div className="path-hero-actions">
            {finished ? (
              <span className="path-enrolled path-enrolled-done"><Icon name="check" size={14} strokeWidth={2.4} /> You finished this roadmap</span>
            ) : !started ? (
              <button type="button" className="btn btn-primary" onClick={() => startRoadmap(rm.id)}>
                Start this roadmap <Icon name="arrow" size={16} />
              </button>
            ) : (
              <Link className="btn btn-primary" href={sheetHref(st.nextSheet)}>
                Continue: {st.nextSheet.title} <Icon name="arrow" size={16} />
              </Link>
            )}
          </div>
        </div>
        <div className="path-hero-progress">
          <Ring pct={st.pct} />
          <div>
            <b>{st.stepsDone} of {rm.steps.length}</b>
            <span className="muted small">modules complete</span>
            <span className="muted small">{st.items.complete}/{st.items.total} items done</span>
          </div>
        </div>
      </header>

      {!started ? (
        <>
          <p className="muted road-intro">Here&apos;s what&apos;s on this roadmap. Press start and it turns into your road, one module at a time.</p>
          <ModuleList st={st} done={s.done} cur={-1} />
        </>
      ) : (
        <>
          <div className="view-toggle" role="group" aria-label="View">
            <button type="button" className={view === "road" ? "on" : ""} aria-pressed={view === "road"} onClick={() => setView("road")}>
              <Icon name="map" size={15} /> Road
            </button>
            <button type="button" className={view === "list" ? "on" : ""} aria-pressed={view === "list"} onClick={() => setView("list")}>
              <Icon name="menu" size={15} /> List
            </button>
          </div>

          {view === "list" ? (
            <ModuleList st={st} done={s.done} cur={cur} />
          ) : (
            <div className="road-layout">
              <div className="card road-card">
                <Road steps={st.steps} cur={cur} avatar={initials(s.account?.name)} selected={sel} onSelect={select} />
              </div>
              <aside className="road-panel" ref={panelRef}>
                <div className="card module-panel">
                  <div className="row-between">
                    <span className="muted small">Module {sel + 1} of {rm.steps.length}</span>
                    {selState === "current" ? <span className="path-enrolled">You&apos;re here</span>
                      : selState === "done" ? <span className="path-enrolled path-enrolled-done"><Icon name="check" size={13} strokeWidth={2.4} /> Done</span>
                      : <span className="status status-idle">Coming up</span>}
                  </div>
                  <h2>{step.title}</h2>
                  <p className="muted small">{step.about}</p>
                  <div className="module-panel-progress">
                    <Progress value={step.total ? Math.round((step.complete / step.total) * 100) : 0} size="sm" tone={step.isDone ? "green" : "blue"} label="Module progress" />
                    <span className="small muted">{step.complete}/{step.total} items</span>
                  </div>
                  <Sheets sheets={step.sheetObjs} done={s.done} />
                  <div className="module-panel-nav">
                    <button type="button" className="btn btn-grey btn-sm" disabled={sel === 0} onClick={() => setPicked(sel - 1)}>
                      <Icon name="back" size={15} /> Previous
                    </button>
                    <button type="button" className="btn btn-grey btn-sm" disabled={sel === rm.steps.length - 1} onClick={() => setPicked(sel + 1)}>
                      Next <Icon name="arrow" size={15} />
                    </button>
                  </div>
                </div>
                <div className="card aside-card">
                  <span className="eyebrow">Skills you&apos;ll build</span>
                  <ul className="skill-tags">{rm.skills.map((k) => <li key={k}>{k}</li>)}</ul>
                </div>
                <div className={`card aside-card path-complete ${finished ? "is-done" : ""}`}>
                  <div className="path-complete-top">
                    <span className="path-complete-icon"><Icon name="award" size={22} /></span>
                    <div>
                      <b>{finished ? "Roadmap complete" : "Finish this roadmap"}</b>
                      <span className="muted small">{finished ? "Every module is done." : `${rm.steps.length - st.stepsDone} modules to go`}</span>
                    </div>
                  </div>
                  <PathMap steps={st.steps} current={st.current} size="md" />
                </div>
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
}
