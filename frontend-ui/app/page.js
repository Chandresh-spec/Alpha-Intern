import Link from "next/link";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import NotebookPages from "./components/NotebookPages";
import { SketchDefs, SketchDesk, SubjectDoodle, Underline, ArrowDown, PaperPlane } from "./components/Sketch";
import { SUBJECTS, ROADMAPS, subjectSheets } from "./data/catalog";

const FAQ = [
  ["Is it actually free?", "Yes, fully. No paid plan, no trial that runs out, and nobody asks for your card."],
  ["Why do I need an account?", "So your ticks are still there tomorrow. We only ask for your name, email and phone number."],
  [
    "Who picks the videos and problems?",
    "Our team does. They open where they live, like YouTube or LeetCode, in a new tab, so you never lose your sheet.",
  ],
  [
    "Can I just open a link and call it done?",
    "You can, but it won't count. Only the tick counts, and only you can tick it. Be honest with yourself.",
  ],
  ["More subjects coming?", "Yes. We keep adding topics and sheets."],
];

const TIPS = [
  "Pick one subject and stay with it for a couple of weeks. Hopping around feels productive. It isn't.",
  "Try the problem first. Watch the video when you're stuck, not before.",
  "Only tick what you actually finished. Nobody else sees your tracker, so there's no one to impress.",
];

// One line of personality per subject.
const TAGLINES = {
  dsa: "the main character of every interview",
  oops: "classes, but make it make sense",
  cn: "how your reels actually reach you",
  os: "what your laptop is doing when the fan goes crazy",
  dbms: "SELECT * FROM your_future",
  "system-design": "how you'd build the app you're scrolling",
};

const BEFORE = [
  "43 tabs open, none of them finished",
  "3 playlists, all stopped at episode 4",
  "a notes file called dsa_final_final_v2",
  "no idea what you covered last week",
];

const AFTER = [
  "one sheet per topic, everything on it",
  "tick it when it's done, that's it",
  "a heatmap of the days you showed up",
  "a roadmap that tells you what's next",
];

const lower = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

function roadmapLine(r) {
  const [a, b, c] = r.steps.map((s) => s.title);
  return `${a}, then ${lower(b)}, then ${lower(c)}`;
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <SketchDefs />
      <main>
        <section className="l-hero">
          <div className="container l-hero-grid">
            <div>
              <span className="sticker sticker-lime">placement szn is coming</span>
              <h1>
                Stop collecting links.
                <span>
                  Start{" "}
                  <em className="hl">
                    finishing
                    <Underline />
                  </em>{" "}
                  topics.
                </span>
              </h1>
              <p className="l-lead">
                Every placement topic on one sheet: the videos, the problems, the notes. Work through it, tick it off,
                watch your progress actually move. Free for students.
              </p>
              <div className="l-actions">
                <Link href="/signup" className="btn btn-primary btn-lg">Start for free</Link>
                <Link href="/login" className="btn btn-grey btn-lg">I have an account</Link>
              </div>
              <p className="hero-aside">no card, no catch, no 7 day trial.</p>
            </div>
            <div className="nb-wrap">
              <span className="sticker sticker-pink sticker-nb1">free. fr.</span>
              <span className="sticker sticker-white sticker-nb2">0 tabs harmed</span>
              <NotebookPages />
            </div>
          </div>
        </section>

        <section className="l-section">
          <div className="container">
            <span className="kicker">be honest</span>
            <h2>Your prep right now vs. with a sheet.</h2>
            <div className="vibe">
              <div className="vibe-card vibe-before">
                <span className="vibe-tag">right now</span>
                <ul>
                  {BEFORE.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <span className="vibe-arrow" aria-hidden="true">→</span>
              <div className="vibe-card vibe-after">
                <span className="vibe-tag">with Alpha Intern</span>
                <ul>
                  {AFTER.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="l-section" id="how">
          <div className="container">
            <span className="kicker">the whole setup</span>
            <h2>One sheet open. That&apos;s it.</h2>
            <p className="l-sub">Watch it, solve it, tick it. Then the next one.</p>
            <div className="sk-paper">
              <SketchDesk />
              <SketchDesk narrow />
            </div>
          </div>
        </section>

        <section className="l-section" id="subjects">
          <div className="container">
            <span className="kicker">what you&apos;ll study</span>
            <h2>Six subjects to start with.</h2>
            <p className="l-sub">The ones that show up in pretty much every placement round.</p>
            <ul className="l-subjects">
              {SUBJECTS.map((s) => (
                <li key={s.id}>
                  <SubjectDoodle id={s.id} />
                  <div>
                    <b>
                      {s.name} <i className="l-tagline">{TAGLINES[s.id]}</i>
                    </b>
                    <span>{s.topics.map((t) => t.title).join(", ")}</span>
                  </div>
                  <span className="l-count">{subjectSheets(s).length} sheets</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="l-section">
          <div className="container l-split">
            <div className="l-copy">
              <h2>One sheet per topic.</h2>
              <p>
                Open a topic and it&apos;s all there: a couple of videos to get it, some reading if you want it, and the
                problems to practise on.
              </p>
              <p>Finished something? Tick it. Opening a link doesn&apos;t count, so your progress is real.</p>
            </div>
            <div className="shot-wrap">
              <p className="scribble scribble-sheet">
                tick it only when you&apos;re done
                <ArrowDown />
              </p>
              <figure className="shot shot-sheet">
                <picture>
                  <source media="(max-width: 640px)" srcSet="/screens/sheet-phone.png" width="750" height="1520" />
                  <img src="/screens/sheet.png" alt="A learning sheet for Two Pointers with videos, problems and tick boxes" width="1200" height="1128" />
                </picture>
              </figure>
            </div>
          </div>
        </section>

        <section className="l-section">
          <div className="container l-split l-split-rev">
            <div className="shot-wrap">
              <p className="scribble scribble-heat">
                every square is a day you studied
                <ArrowDown />
              </p>
              <figure className="shot">
                <picture>
                  <source media="(max-width: 640px)" srcSet="/screens/activity-phone.png" width="630" height="372" />
                  <img src="/screens/activity.png" alt="Activity heatmap showing the days a student studied" width="1200" height="372" />
                </picture>
              </figure>
            </div>
            <div className="l-copy">
              <h2>See the days you showed up.</h2>
              <p>
                Every day you finish something gets a square. Your dashboard also shows how far you are in each subject
                and which sheet to open next, so you never sit there thinking &quot;ok but what now&quot;.
              </p>
            </div>
          </div>
        </section>

        <section className="l-section">
          <div className="container chat-wrap">
            <div className="l-copy">
              <span className="kicker">sound familiar?</span>
              <h2>Every placement group chat, ever.</h2>
              <p>Someone always asks which playlist. There are always twelve answers. We picked for you.</p>
            </div>
            <div className="chat" aria-label="A made-up group chat between students">
              <div className="chat-head">
                <b>CSE 3rd yr placements</b>
                <span>4 online</span>
              </div>
              <div className="chat-body">
                <p className="msg in"><b>rohan</b>guys which playlist for DP</p>
                <p className="msg in"><b>sneha</b>there are like 12 good ones</p>
                <p className="msg in"><b>rohan</b>which one do YOU use</p>
                <p className="msg in"><b>sneha</b>all of them. finished none</p>
                <p className="msg out">just use one sheet. videos and problems are already picked</p>
                <p className="msg in"><b>rohan</b>wait that&apos;s actually it??</p>
                <p className="msg out">yep. tick it when you&apos;re done</p>
              </div>
            </div>
          </div>
        </section>

        <section className="l-section" id="roadmaps">
          <div className="container">
            <span className="kicker">the plan</span>
            <h2>No clue where to start? Fair.</h2>
            <p className="l-sub">Follow a roadmap. Each step links to the sheets it needs.</p>
            <ul className="l-roadmaps">
              {ROADMAPS.map((r) => (
                <li key={r.id}>
                  <Link href={`/roadmaps/${r.id}`} className="l-roadmap-link">
                    <div>
                      <b>{r.title}</b>
                      <span>{roadmapLine(r)}, and so on.</span>
                    </div>
                    <span className="l-count">{r.steps.length} steps &rsaquo;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="l-section">
          <div className="container">
            <div className="l-note">
              <span className="np-tape" />
              <h2>Real talk before you start</h2>
              <ol>
                {TIPS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              <p className="l-sign">- Team Alpha Intern</p>
            </div>
          </div>
        </section>

        <section className="l-section" id="faq">
          <div className="container l-faq">
            <h2>You might be wondering.</h2>
            <div>
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="l-end">
          <div className="container">
            <PaperPlane />
            <h2>Ok, you&apos;ve scrolled enough.</h2>
            <p>Go open your first sheet. Future you will be thankful.</p>
            <Link href="/signup" className="btn btn-primary btn-lg">Start for free</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
