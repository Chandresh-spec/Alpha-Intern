"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "../../components/Icons";
import { Progress, initials } from "../../components/ui";
import { ALL_RESOURCES, ALL_SHEETS, SUBJECTS } from "../../data/catalog";
import { logOut, resetProgress, useStore } from "../../lib/store";
import { activeDays, formatDay, sheetsFinished, subjectProgress } from "../../lib/derive";

export default function ProfilePage() {
  const s = useStore();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  if (!s?.account) return null;
  const a = s.account;
  const phone = a.phone;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Profile</h1>
          <p className="muted">Your details and how far you've got.</p>
        </div>
      </header>

      <div className="profile-grid">
        <div className="card profile-card">
          <div className="profile-id">
            <span className="avatar avatar-lg">{initials(a.name)}</span>
            <div>
              <h2>{a.name}</h2>
              <span className="muted small">Member since {formatDay(a.joined)}</span>
            </div>
          </div>
          <dl className="details">
            <div>
              <dt><Icon name="user" size={16} /> Full name</dt>
              <dd>{a.name}</dd>
            </div>
            <div>
              <dt><Icon name="mail" size={16} /> Email address</dt>
              <dd>{a.email}</dd>
            </div>
            <div>
              <dt><Icon name="phone" size={16} /> Phone number</dt>
              <dd>+91 {phone.slice(0, 5)} {phone.slice(5)}</dd>
            </div>
            <div>
              <dt><Icon name="shield" size={16} /> Privacy</dt>
              <dd>Your progress is visible only to you.</dd>
            </div>
          </dl>
          <button
            className="btn btn-outline btn-block"
            onClick={() => {
              logOut();
              router.push("/");
            }}
          >
            <Icon name="logout" size={16} /> Log out
          </button>
        </div>

        <div className="card">
          <div className="block-head">
            <h2>Progress summary</h2>
          </div>
          <div className="profile-stats">
            <div><b>{Object.keys(s.done).length}</b><span className="muted small">of {ALL_RESOURCES.length} items</span></div>
            <div><b>{sheetsFinished(s.done)}</b><span className="muted small">of {ALL_SHEETS.length} sheets</span></div>
            <div><b>{activeDays(s.activity)}</b><span className="muted small">active {activeDays(s.activity) === 1 ? "day" : "days"}</span></div>
          </div>
          <ul className="subject-bars">
            {SUBJECTS.map((sub) => {
              const p = subjectProgress(sub, s.done);
              return (
                <li key={sub.id}>
                  <Link href={`/subjects/${sub.id}`}>{sub.name}</Link>
                  <Progress value={p.pct} size="sm" label={`${sub.name} progress`} />
                  <span className="muted small">{p.complete}/{p.total}</span>
                </li>
              );
            })}
          </ul>
          <div className="danger-zone">
            {confirm ? (
              <>
                <span className="small">This clears every completed item and your activity history.</span>
                <div className="row-gap">
                  <button className="btn btn-danger btn-sm" onClick={() => { resetProgress(); setConfirm(false); }}>Reset progress</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>Cancel</button>
                </div>
              </>
            ) : (
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(true)}>Reset my progress</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
