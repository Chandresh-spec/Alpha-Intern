"use client";
import Link from "next/link";
import { Icon } from "../../components/Icons";
import { Progress } from "../../components/ui";
import { SUBJECTS, subjectSheets } from "../../data/catalog";
import { TAGLINES } from "../../data/flavor";
import { useStore } from "../../lib/store";
import { subjectProgress, subjectSheetsFinished } from "../../lib/derive";

export default function SubjectsPage() {
  const s = useStore();
  if (!s) return null;
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Subjects</h1>
          <p className="muted">Pick one to see its topics.</p>
        </div>
      </header>
      <div className="list-card card">
        {SUBJECTS.map((sub) => {
          const p = subjectProgress(sub, s.done);
          return (
            <Link key={sub.id} href={`/subjects/${sub.id}`} className="subject-row">
              <span className="code-badge code-badge-lg">{sub.code}</span>
              <div className="subject-row-main">
                <div className="subject-row-title">
                  <h2>{sub.name}</h2>
                  <span className="subject-vibe">{TAGLINES[sub.id]}</span>
                </div>
                <p className="muted">{sub.description}</p>
                <span className="muted small">
                  {sub.topics.length} topics, {subjectSheets(sub).length} sheets
                </span>
              </div>
              <div className="subject-row-progress">
                <div className="row-between small">
                  <span className="muted">{subjectSheetsFinished(sub, s.done)} of {subjectSheets(sub).length} sheets</span>
                  <b>{p.pct}%</b>
                </div>
                <Progress value={p.pct} size="sm" label={`${sub.name} progress`} />
              </div>
              <Icon name="chevron" size={18} className="row-chevron" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
