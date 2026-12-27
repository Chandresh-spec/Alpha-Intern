import { ALL_SHEETS, ALL_RESOURCES, getSheet, sheetResources, subjectResources, subjectSheets } from "../data/catalog";
import { progress } from "./store";

export const sheetProgress = (sh, done) => progress(sheetResources(sh), done);
export const subjectProgress = (s, done) => progress(subjectResources(s), done);
export const isSheetDone = (sh, done) => sheetResources(sh).every((r) => done[r.id]);

export const sheetsFinished = (done) => ALL_SHEETS.filter((sh) => isSheetDone(sh, done)).length;
export const subjectSheetsFinished = (s, done) => subjectSheets(s).filter((sh) => isSheetDone(sh, done)).length;

// Rough time to finish a sheet, used for "about 6 hours" on learning paths
const MINUTES = { video: 15, docs: 10, pdf: 15, link: 10 };
const PROBLEM_MINUTES = { Easy: 15, Medium: 25, Hard: 40 };
export const sheetMinutes = (sh) =>
  sheetResources(sh).reduce((a, r) => a + (r.type === "problem" ? PROBLEM_MINUTES[r.level] || 20 : MINUTES[r.type] || 10), 0);
export const formatHours = (min) => {
  if (min < 60) return `${min} min`;
  const h = min / 60;
  if (h >= 10) return `${Math.round(h)} hours`;
  const half = Math.round(h * 2) / 2;
  return half === 1 ? "1 hour" : `${String(half).replace(".5", "½")} hours`;
};

/** Each roadmap step is complete when all of its linked sheets are complete. */
export function roadmapState(rm, done) {
  const steps = rm.steps.map((st) => {
    const sheets = st.sheets.map(getSheet);
    const res = sheets.flatMap(sheetResources);
    const p = progress(res, done);
    return { ...st, sheetObjs: sheets, ...p, isDone: p.total > 0 && p.complete === p.total };
  });
  const stepsDone = steps.filter((s) => s.isDone).length;
  const current = steps.findIndex((s) => !s.isDone);
  const sheets = [...new Map(steps.flatMap((st) => st.sheetObjs).map((sh) => [sh.id, sh])).values()];
  const items = progress(sheets.flatMap(sheetResources), done);
  const minutes = sheets.reduce((a, sh) => a + sheetMinutes(sh), 0);
  const nextSheet = current === -1 ? null : steps[current].sheetObjs.find((sh) => !isSheetDone(sh, done)) || null;
  return {
    steps, stepsDone, current, sheets, items, minutes, nextSheet,
    sheetsDone: sheets.filter((sh) => isSheetDone(sh, done)).length,
    pct: Math.round((stepsDone / steps.length) * 100),
  };
}

export function recentCompletions(done, n = 6) {
  return Object.entries(done)
    .sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0))
    .slice(0, n)
    .map(([id, day]) => ({ ...ALL_RESOURCES.find((r) => r.id === id), day }))
    .filter((r) => r.title);
}

export function activeDays(activity, days = 365) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return Object.entries(activity).filter(([d, n]) => n > 0 && new Date(d) >= cutoff).length;
}

export const formatDay = (key) =>
  new Date(key + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** A roadmap counts as started once the student presses Start or ticks anything in it. */
export const isRoadmapStarted = (rm, s) => Boolean(s.started?.[rm.id]) || roadmapState(rm, s.done).items.complete > 0;

/** Continue learning: the last opened sheet, or the next unfinished one after it. */
export function continueSheet(lastSheet, done) {
  const unfinished = (sh) => sheetProgress(sh, done).pct < 100;
  const last = lastSheet && getSheet(lastSheet);
  const lastIdx = last ? ALL_SHEETS.indexOf(last) : -1;
  return (
    (last && unfinished(last) && last) ||
    ALL_SHEETS.slice(lastIdx + 1).find(unfinished) ||
    ALL_SHEETS.find(unfinished) ||
    ALL_SHEETS[0]
  );
}
