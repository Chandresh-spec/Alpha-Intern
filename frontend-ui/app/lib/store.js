"use client";
/*
  Student account and progress, kept in this browser (localStorage) so the
  whole V1 student flow can be tried without a backend.

  When the backend exists, swap these actions for API calls:
    signUp     → POST /api/auth/signup      { name, email, phone }
    logIn      → POST /api/auth/login       (method still to be decided: password or OTP)
    toggleDone → POST /api/me/progress      { resourceId, done }
    startRoadmap → POST /api/me/roadmaps    { roadmapId }
    state.done / state.activity → GET /api/me/progress
  Progress must always be stored against the logged-in student's account.
*/
import { useSyncExternalStore } from "react";
import { ALL_RESOURCES } from "../data/catalog";

const KEY = "alpha-intern-v1";
const EMPTY = { account: null, loggedIn: false, done: {}, activity: {}, lastSheet: null, started: {} };

let state = null;
const listeners = new Set();

function load() {
  if (state) return state;
  try {
    state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    state = { ...EMPTY };
  }
  return state;
}

function save(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(fn) {
  listeners.add(fn);
  const onStorage = (e) => {
    if (e.key === KEY) {
      state = null;
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns the store state, or null during server render / before hydration. */
export function useStore() {
  return useSyncExternalStore(subscribe, load, () => null);
}

export const dayKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/* ---------- validation ---------- */

/** Mobile number as 10 digits: drops spaces, dashes and a leading +91 / 0. */
export function tenDigits(phone = "") {
  const d = phone.replace(/[^\d+]/g, "");
  if (d.startsWith("+91")) return d.slice(3);
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  return d;
}

export function validateSignup({ name, email, phone }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((email || "").trim())) errors.email = "Enter a valid email address.";
  if (!/^[6-9]\d{9}$/.test(tenDigits(phone))) errors.phone = "Enter a valid 10-digit mobile number.";
  return errors;
}

/* ---------- actions ---------- */

export function signUp({ name, email, phone }) {
  save({
    ...EMPTY,
    account: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: tenDigits(phone),
      joined: dayKey(),
    },
    loggedIn: true,
  });
}

/** Returns an error message, or null when logged in. */
export function logIn(email) {
  const s = load();
  const e = (email || "").trim().toLowerCase();
  if (!s.account || s.account.email !== e) return "No account found with this email. Create one first.";
  save({ ...s, loggedIn: true });
  return null;
}

export function logOut() {
  save({ ...load(), loggedIn: false });
}

export function toggleDone(resourceId) {
  const s = load();
  const today = dayKey();
  const done = { ...s.done };
  const activity = { ...s.activity };
  if (done[resourceId]) {
    if (done[resourceId] === today && activity[today]) {
      activity[today] -= 1;
      if (!activity[today]) delete activity[today];
    }
    delete done[resourceId];
  } else {
    done[resourceId] = today;
    activity[today] = (activity[today] || 0) + 1;
  }
  save({ ...s, done, activity });
}

export function startRoadmap(roadmapId) {
  const s = load();
  save({ ...s, started: { ...s.started, [roadmapId]: dayKey() } });
}

export function setLastSheet(sheetId) {
  const s = load();
  if (s.lastSheet !== sheetId) save({ ...s, lastSheet: sheetId });
}

export function resetProgress() {
  save({ ...load(), done: {}, activity: {}, lastSheet: null, started: {} });
}

/** Creates a sample student with a few months of recorded activity. */
/** banner: false hides the "sample account" notice (used for product screenshots). */
export function startDemo({ banner = true } = {}) {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const done = {};
  const activity = {};
  const today = new Date();
  const days = [];
  for (let i = 150; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (rand() < (i < 40 ? 0.7 : 0.4)) days.push(dayKey(d));
  }
  // Complete resources in catalog order, spread over the active days.
  const pool = ALL_RESOURCES.filter((r) => ["dsa", "oops", "dbms"].includes(r.subjectId));
  const targets = pool.filter((r, i) => i < 46 || (r.subjectId !== "dsa" && rand() < 0.45));
  targets.forEach((r, i) => {
    const day = days[Math.min(days.length - 1, Math.floor((i / targets.length) * days.length))];
    done[r.id] = day;
  });
  Object.values(done).forEach((d) => (activity[d] = (activity[d] || 0) + 1));
  save({
    account: { name: "Aarav Sharma", email: "aarav@example.com", phone: "9876543210", joined: days[0], demo: banner },
    loggedIn: true,
    done,
    activity,
    lastSheet: "sliding-window",
    started: { dsa: days[0], "core-cs": days[20], placement: days[40] },
  });
}

/* ---------- derived progress ---------- */

export const countDone = (resources, done) => resources.filter((r) => done[r.id]).length;

export function progress(resources, done) {
  const total = resources.length;
  const complete = countDone(resources, done);
  return { complete, total, pct: total ? Math.round((complete / total) * 100) : 0 };
}
