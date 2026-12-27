"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Icon, TYPE_ICON } from "../../../../components/Icons";
import { Crumbs, Level, Progress, Status } from "../../../../components/ui";
import { RESOURCE_TYPES, getSheet, getSubject, subjectSheets } from "../../../../data/catalog";
import { setLastSheet, toggleDone, useStore, progress } from "../../../../lib/store";
import { sheetProgress } from "../../../../lib/derive";

export default function SheetView({ id }) {
  const s = useStore();
  const sh = getSheet(id);
  const sub = getSubject(sh.subjectId);
  const topic = sub.topics.find((t) => t.id === sh.topicId);

  useEffect(() => {
    setLastSheet(id);
  }, [id]);

  if (!s) return null;
  const p = sheetProgress(sh, s.done);
  const all = subjectSheets(sub);
  const idx = all.findIndex((x) => x.id === sh.id);
  const prev = all[idx - 1];
  const next = all[idx + 1];

  return (
    <div className="page">
      <Crumbs
        items={[
          { label: "Subjects", href: "/subjects" },
          { label: sub.name, href: `/subjects/${sub.id}` },
          { label: topic.title, href: `/subjects/${sub.id}` },
          { label: sh.title },
        ]}
      />

      <header className="page-head sheet-head">
        <div>
          <h1>{sh.title}</h1>
          <p className="muted">{sh.summary}</p>
        </div>
      </header>

      <div className="sheet-layout">
        <div className="sheet-main">
          {sh.groups.map((g) => {
            const gp = progress(g.resources, s.done);
            return (
              <details key={g.title} className="card res-group" open>
                <summary className="res-group-head">
                  <h2>{g.title}</h2>
                  <span className="muted small">
                    {gp.complete} of {gp.total} done
                  </span>
                  <Icon name="chevronDown" size={18} className="topic-caret" />
                </summary>
                <ul className="res-list">
                  {g.resources.map((r) => {
                    const isDone = !!s.done[r.id];
                    return (
                      <li key={r.id} className={`res-item ${isDone ? "is-done" : ""}`}>
                        <button
                          className="check check-btn"
                          onClick={() => toggleDone(r.id)}
                          aria-pressed={isDone}
                          aria-label={`${isDone ? "Mark as not done" : "Mark as done"}: ${r.title}`}
                        >
                          {isDone && <Icon name="check" size={14} strokeWidth={2.5} />}
                        </button>
                        <span className={`type type-${r.type}`}><Icon name={TYPE_ICON[r.type]} size={16} /></span>
                        <div className="res-text">
                          <span className="res-title">{r.title}</span>
                          <span className="muted small">
                            {RESOURCE_TYPES[r.type].label} on {r.source}
                          </span>
                        </div>
                        <Level level={r.level} />
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm res-open" aria-label={`Open ${r.title} in a new tab`}>
                          Open
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}
          <p className="hint">
            Opening a link doesn't mark it as done. Tick the box once you've actually finished it.
          </p>
        </div>

        <aside className="sheet-side">
          <div className="card">
            <div className="row-between">
              <span className="muted small">Sheet progress</span>
              <Status complete={p.complete} total={p.total} />
            </div>
            <div className="big-pct">{p.pct}%</div>
            <Progress value={p.pct} label="Sheet progress" />
            <p className="muted small mt-8">
              {p.complete} of {p.total} items completed
            </p>
            <Link href={`/subjects/${sub.id}`} className="btn btn-outline btn-block mt-16">
              Back to {sub.code} topics
            </Link>
          </div>

          <div className="card">
            <h3 className="side-title">In {topic.title}</h3>
            <ul className="side-sheets">
              {topic.sheets.map((x) => {
                const xp = sheetProgress(x, s.done);
                return (
                  <li key={x.id}>
                    <Link href={`/subjects/${sub.id}/${x.id}`} className={x.id === sh.id ? "current" : ""} aria-current={x.id === sh.id ? "page" : undefined}>
                      <span className={`dot ${xp.pct === 100 ? "dot-done" : xp.complete ? "dot-progress" : ""}`} />
                      <span className="side-sheet-title">{x.title}</span>
                      <span className="muted small">{xp.complete}/{xp.total}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="pager">
            {prev ? (
              <Link href={`/subjects/${sub.id}/${prev.id}`} className="card pager-link">
                <span className="muted small">Previous</span>
                <span>{prev.title}</span>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`/subjects/${sub.id}/${next.id}`} className="card pager-link pager-next">
                <span className="muted small">Next</span>
                <span>{next.title}</span>
              </Link>
            ) : <span />}
          </div>
        </aside>
      </div>
    </div>
  );
}
