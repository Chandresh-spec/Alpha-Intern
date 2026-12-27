"use client";
import Link from "next/link";
import Heatmap from "../../components/Heatmap";
import { Icon, TYPE_ICON } from "../../components/Icons";
import { Progress } from "../../components/ui";
import { ALL_RESOURCES, ALL_SHEETS, ROADMAPS, SUBJECTS, getSheet, getSubject, sheetResources, subjectSheets } from "../../data/catalog";
import { useStore } from "../../lib/store";
import {
  activeDays,
  formatDay,
  recentCompletions,
  roadmapState,
  sheetProgress,
  sheetsFinished,
  subjectProgress,
  subjectSheetsFinished,
  continueSheet,
} from "../../lib/derive";

export default function Dashboard() {
  const s = useStore();
  if (!s?.account) return null;
  const { done, activity, account } = s;

  const totalDone = Object.keys(done).length;
  const finished = sheetsFinished(done);
  const days = activeDays(activity);
  const lastDay = Object.keys(activity).sort().pop();
  const recent = recentCompletions(done);

  const cont = continueSheet(s.lastSheet, done);
  const contP = sheetProgress(cont, done);
  const contSubject = getSubject(cont.subjectId);
  const nextItem = sheetResources(cont).find((r) => !done[r.id]);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="hello-hand">Hi, {account.name.split(" ")[0]} :)</p>
          <h1>Welcome to your complete placement preparation journey.</h1>
        </div>
      </header>

      <section className="stats" aria-label="Progress overview">
        <div className="card stat">
          <span className="stat-label"><Icon name="check" size={16} /> Items completed</span>
          <b>{totalDone}</b>
          <span className="muted small">of {ALL_RESOURCES.length} resources</span>
        </div>
        <div className="card stat">
          <span className="stat-label"><Icon name="layers" size={16} /> Sheets finished</span>
          <b>{finished}</b>
          <span className="muted small">of {ALL_SHEETS.length} learning sheets</span>
        </div>
        <div className="card stat">
          <span className="stat-label"><Icon name="calendar" size={16} /> Active days</span>
          <b>{days}</b>
          <span className="muted small">in the last 12 months</span>
        </div>
        <div className="card stat">
          <span className="stat-label"><Icon name="clock" size={16} /> Last activity</span>
          <b className="stat-date">{lastDay ? formatDay(lastDay) : "None yet"}</b>
          <span className="muted small">{lastDay ? "Most recent completion" : "Tick an item to start"}</span>
        </div>
      </section>

      <section className="card continue">
        <div className="continue-main">
          <span className="muted small">{contP.complete > 0 ? "Pick up where you left off" : "Start here"}</span>
          <h2>{cont.title}</h2>
          <p className="muted">
            {cont.topicTitle}, {contSubject.name}
          </p>
          <div className="continue-progress">
            <Progress value={contP.pct} label={`${cont.title} progress`} />
            <span className="small muted">
              {contP.complete} of {contP.total} done
            </span>
          </div>
        </div>
        <div className="continue-side">
          {nextItem && (
            <div className="next-item">
              <span className="muted small">Next up</span>
              <span className="next-item-row">
                <span className={`type type-${nextItem.type}`}><Icon name={TYPE_ICON[nextItem.type]} size={14} /></span>
                {nextItem.title}
              </span>
            </div>
          )}
          <Link href={`/subjects/${cont.subjectId}/${cont.id}`} className="btn btn-primary">
            {contP.complete > 0 ? "Continue" : "Open sheet"}
          </Link>
        </div>
      </section>

      <section>
        <div className="block-head">
          <h2>Learning sections</h2>
          <Link href="/subjects" className="link-more">All subjects</Link>
        </div>
        <div className="subject-grid">
          {SUBJECTS.map((sub) => {
            const p = subjectProgress(sub, done);
            return (
              <Link key={sub.id} href={`/subjects/${sub.id}`} className="card subject-card is-link">
                <div className="subject-card-top">
                  <span className="code-badge">{sub.code}</span>
                  <span className="muted small">{p.pct}%</span>
                </div>
                <h3>{sub.name}</h3>
                <Progress value={p.pct} size="sm" label={`${sub.name} progress`} />
                <span className="muted small">
                  {subjectSheetsFinished(sub, done)} of {subjectSheets(sub).length} sheets done
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="dash-row">
        <div className="card">
          <div className="block-head">
            <h2>Activity</h2>
            <span className="muted small">{days} active {days === 1 ? "day" : "days"} in the last year</span>
          </div>
          <Heatmap activity={activity} />
        </div>
        <div className="card">
          <div className="block-head">
            <h2>Recently completed</h2>
          </div>
          {recent.length ? (
            <ul className="recent">
              {recent.map((r) => {
                const sh = getSheet(r.sheetId);
                return (
                  <li key={r.id}>
                    <span className={`type type-${r.type}`}><Icon name={TYPE_ICON[r.type]} size={14} /></span>
                    <div>
                      <Link href={`/subjects/${sh.subjectId}/${sh.id}`}>{r.title}</Link>
                      <span className="muted small">{getSubject(sh.subjectId).code}, {formatDay(r.day)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="empty-note">Nothing yet. Open a sheet and tick an item when you finish it.</p>
          )}
        </div>
      </section>

      <section>
        <div className="block-head">
          <h2>Roadmaps</h2>
          <Link href="/roadmaps" className="link-more">All roadmaps</Link>
        </div>
        <div className="roadmap-grid">
          {ROADMAPS.map((rm) => {
            const st = roadmapState(rm, done);
            const cur = st.steps[st.current];
            return (
              <Link key={rm.id} href={`/roadmaps/${rm.id}`} className="card roadmap-card is-link">
                <div className="roadmap-card-top">
                  <Icon name="map" size={18} />
                  <span className="muted small">{st.stepsDone} of {rm.steps.length} steps</span>
                </div>
                <h3>{rm.title}</h3>
                <Progress value={st.pct} size="sm" label={`${rm.title} progress`} />
                <span className="muted small">{cur ? <>Next: {cur.title}</> : "All steps complete"}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
