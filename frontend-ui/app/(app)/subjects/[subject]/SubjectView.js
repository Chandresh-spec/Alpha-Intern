"use client";
import Link from "next/link";
import { Icon, TYPE_ICON } from "../../../components/Icons";
import { Crumbs, Progress, Status } from "../../../components/ui";
import { RESOURCE_TYPES, getSubject, sheetResources, subjectSheets } from "../../../data/catalog";
import { useStore, progress } from "../../../lib/store";
import { isSheetDone, sheetProgress, subjectProgress, subjectSheetsFinished } from "../../../lib/derive";

function typeCounts(sh) {
  const c = {};
  sheetResources(sh).forEach((r) => (c[r.type] = (c[r.type] || 0) + 1));
  return Object.keys(RESOURCE_TYPES).filter((t) => c[t]).map((t) => [t, c[t]]);
}

export default function SubjectView({ id }) {
  const s = useStore();
  const sub = getSubject(id);
  if (!s) return null;
  const p = subjectProgress(sub, s.done);
  const sheets = subjectSheets(sub);

  return (
    <div className="page">
      <Crumbs items={[{ label: "Subjects", href: "/subjects" }, { label: sub.name }]} />
      <header className="page-head subject-head">
        <div className="subject-head-main">
          <span className="code-badge code-badge-lg">{sub.code}</span>
          <div>
            <h1>{sub.name}</h1>
            <p className="muted">{sub.description}</p>
          </div>
        </div>
        <div className="card summary-card">
          <div className="row-between">
            <span className="muted small">Subject progress</span>
            <b>{p.pct}%</b>
          </div>
          <Progress value={p.pct} label={`${sub.name} progress`} />
          <div className="summary-facts small muted">
            <span>{subjectSheetsFinished(sub, s.done)} of {sheets.length} sheets</span>
            <span>{p.complete} of {p.total} items</span>
          </div>
        </div>
      </header>

      <div className="topics">
        {sub.topics.map((t, ti) => {
          const tRes = t.sheets.flatMap(sheetResources);
          const tp = progress(tRes, s.done);
          const tDone = t.sheets.filter((sh) => isSheetDone(sh, s.done)).length;
          return (
            <details key={t.id} className="card topic" open>
              <summary className="topic-head">
                <span className="topic-num">{ti + 1}</span>
                <div className="topic-title">
                  <h2>{t.title}</h2>
                  <span className="muted small">
                    {tDone} of {t.sheets.length} {t.sheets.length === 1 ? "sheet" : "sheets"} complete
                  </span>
                </div>
                <div className="topic-progress">
                  <Progress value={tp.pct} size="sm" label={`${t.title} progress`} />
                </div>
                <Icon name="chevronDown" size={18} className="topic-caret" />
              </summary>
              <ul className="sheet-list">
                {t.sheets.map((sh) => {
                  const sp = sheetProgress(sh, s.done);
                  return (
                    <li key={sh.id}>
                      <Link href={`/subjects/${sub.id}/${sh.id}`} className="sheet-row">
                        <div className="sheet-row-main">
                          <h3>{sh.title}</h3>
                          <p className="muted small">{sh.summary}</p>
                          <div className="type-counts">
                            {typeCounts(sh).map(([type, n]) => (
                              <span key={type} className="type-count">
                                <span className={`type type-${type} type-xs`}><Icon name={TYPE_ICON[type]} size={12} /></span>
                                {n} {n === 1 ? RESOURCE_TYPES[type].label : RESOURCE_TYPES[type].plural}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="sheet-row-side">
                          <Status complete={sp.complete} total={sp.total} />
                          <span className="muted small">{sp.complete}/{sp.total}</span>
                        </div>
                        <Icon name="chevron" size={18} className="row-chevron" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </div>
  );
}
