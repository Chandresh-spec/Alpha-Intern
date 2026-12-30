"use client";
import Link from "next/link";
import Heatmap from "../../components/Heatmap";
import { Icon, TYPE_ICON } from "../../components/Icons";
import { Progress } from "../../components/ui";
import { SUBJECTS, getSubject, sheetResources, subjectSheets } from "../../data/catalog";
import { SUBJECT_TONE } from "../../data/flavor";
import { dayKey, useStore } from "../../lib/store";
import {
  activeDays,
  sheetProgress,
  sheetsFinished,
  subjectProgress,
  subjectSheetsFinished,
  continueSheet,
} from "../../lib/derive";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Monday to Sunday of the current week: ticked if you finished something that day.
function ThisWeek({ activity }) {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const todayKey = dayKey(today);
  const week = WEEKDAYS.map((name, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = dayKey(d);
    return { name, key, did: (activity[key] || 0) > 0, isToday: key === todayKey, future: key > todayKey };
  });
  const count = week.filter((d) => d.did).length;

  return (
    <section className="card this-week" aria-label={`This week: studied on ${count} of 7 days`}>
      <div className="this-week-head">
        <h2>This week</h2>
        <span className="muted small">{count} of 7 days</span>
      </div>
      <ol className="this-week-days">
        {week.map((d) => (
          <li key={d.key} className={`${d.did ? "did" : ""}${d.isToday ? " today" : ""}${d.future ? " future" : ""}`}>
            <span className="tw-box" aria-hidden="true">{d.did ? "✓" : d.isToday ? "?" : ""}</span>
            <span className="tw-name">{d.name}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Dashboard() {
  const s = useStore();
  if (!s?.account) return null;
  const { done, activity, account } = s;

  const totalDone = Object.keys(done).length;
  const finished = sheetsFinished(done);
  const days = activeDays(activity);

  const cont = continueSheet(s.lastSheet, done);
  const contP = sheetProgress(cont, done);
  const contSubject = getSubject(cont.subjectId);
  const nextItem = sheetResources(cont).find((r) => !done[r.id]);
  const left = contP.total - contP.complete;

  return (
    <div className="page">
      <header className="page-head dash-head">
        <div>
          <p className="hello-hand">Hi, {account.name.split(" ")[0]} :)</p>
          <h1>{contP.complete > 0 ? "Today's just one sheet." : "Let's open your first sheet."}</h1>
          <p className="dash-tally">
            <span><b>{days}</b> days active</span>
            <span><b>{finished}</b> sheets finished</span>
            <span><b>{totalDone}</b> things ticked</span>
          </p>
        </div>
        <ThisWeek activity={activity} />
      </header>

      <section className="card continue dash-continue" style={{ "--tone": SUBJECT_TONE[cont.subjectId] }}>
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
          {left > 0 && contP.complete > 0 && <span className="dash-left">{left} left. you got this.</span>}
        </div>
      </section>

      <section>
        <div className="block-head">
          <h2>Your subjects</h2>
          <Link href="/subjects" className="link-more">All subjects</Link>
        </div>
        <div className="subject-grid">
          {SUBJECTS.map((sub) => {
            const p = subjectProgress(sub, done);
            return (
              <Link
                key={sub.id}
                href={`/subjects/${sub.id}`}
                className="card subject-card is-link dash-subj"
                style={{ "--tone": SUBJECT_TONE[sub.id] }}
              >
                <div className="subject-card-top">
                  <span className="code-badge">{sub.code}</span>
                  <span className="dash-pct">{p.pct}%</span>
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

      <section className="card">
        <div className="block-head">
          <h2>Days you showed up</h2>
          <span className="muted small">{days} in the last year</span>
        </div>
        <Heatmap activity={activity} />
      </section>
    </div>
  );
}
