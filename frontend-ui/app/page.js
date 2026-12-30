import Link from "next/link";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import NotebookPages from "./components/NotebookPages";
import { DragSticker, TrySheetLink } from "./components/HeroBits";
import SearchTyping from "./components/SearchTyping";
import MetroMap from "./components/MetroMap";
import { SketchDefs, SubjectDoodle, ArrowDown, PaperPlane } from "./components/Sketch";
import { SUBJECTS, subjectSheets } from "./data/catalog";
import { SUBJECT_TONE, TAGLINES } from "./data/flavor";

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


const TAPE = ["free forever", "one sheet a day", "no card", "actually finish it", "made by students", "tick it off", "close the tab"];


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
              <h1 className="hero-big">
                Placement prep you&apos;ll <em className="hero-serif">actually</em>{" "}
                <b className="hero-circ">
                  finish.
                  <svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M40 20 C 120 -6, 270 4, 288 52 C 302 96, 160 118, 70 104 C 0 92, -6 40, 60 18 C 90 8, 140 6, 170 10" pathLength="1" />
                  </svg>
                </b>
              </h1>
              <p className="l-lead hero-lead">
                One sheet per topic: <b>the video, the problems, the notes</b>, in the right order. Tick it off, close the
                tab, come back tomorrow. That&apos;s the whole thing.
              </p>
              <div className="l-actions hero-actions">
                <Link href="/signup" className="btn btn-primary btn-lg">Start for free &rarr;</Link>
                <TrySheetLink />
                <span className="hero-note">no card. no trial. just free.</span>
              </div>
              <div className="hero-stickers">
                <DragSticker className="sticker-mint hs-1">made by students</DragSticker>
                <DragSticker className="sticker-blue hs-2">0 tabs harmed</DragSticker>
              </div>
              <p className="hero-drag-hint">(psst, you can drag those)</p>
            </div>
            <div className="nb-wrap">
              <DragSticker className="sticker-pink sticker-nb1">free. fr.</DragSticker>
              <NotebookPages />
            </div>
          </div>
        </section>

        <div className="tape" aria-hidden="true">
          <div className="tape-band"><div className="tape-track">
            {[0, 1].map((k) => (
              <span key={k} className="tape-set">
                {TAPE.map((w) => (
                  <span key={w}>{w}<i>✶</i></span>
                ))}
              </span>
            ))}
          </div></div>
        </div>

        <section className="l-section" id="how">
          <div className="container sec-rel">
            <DragSticker className="sticker-yellow ds-tr">tick tick tick</DragSticker>
            <div className="l-stack-head">
              <span className="kicker">the whole setup</span>
              <h2>One sheet per topic.</h2>
              <p className="l-sub">
                Open a topic and it&apos;s all there: the videos, some reading, the problems. Finished something? Tick it.
                Opening a link doesn&apos;t count.
              </p>
              <ol className="l-steps" aria-label="How a sheet works">
                <li><b>1</b> watch</li>
                <li><b>2</b> solve</li>
                <li><b>3</b> tick</li>
              </ol>
            </div>
            <div className="shot-wrap l-stack-shot">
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

        <section className="l-section" id="roadmaps">
          <div className="container sec-rel">
            <DragSticker className="sticker-pink ds-tr">pick one, any one</DragSticker>
            <span className="kicker">the plan</span>
            <h2>No clue where to start? Fair.</h2>
            <p className="l-sub">Pick a line and ride it stop by stop. Every stop links to the sheets it needs.</p>
            <MetroMap />
          </div>
        </section>

        <section className="l-section" id="subjects">
          <div className="container sec-rel">
            <DragSticker className="sticker-lime ds-tr">DSA first. trust.</DragSticker>
            <span className="kicker">what you&apos;ll study</span>
            <h2>Six subjects to start with.</h2>
            <p className="l-sub">The ones that show up in pretty much every placement round.</p>
            <ul className="l-subjects">
              {SUBJECTS.map((s) => (
                <li key={s.id} style={{ "--tone": SUBJECT_TONE[s.id] }}>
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
          <div className="container l-split l-split-rev sec-rel">
            <DragSticker className="sticker-orange ds-tr">don&apos;t break it</DragSticker>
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

        <section className="l-section">
          <div className="container">
            <div className="l-stack-head">
              <span className="kicker">and the googling</span>
              <h2>Everyone googles the same five questions.</h2>
              <p className="l-sub">Here are the straight answers. Each one opens the roadmap or subject that covers it.</p>
            </div>
            <div className="gs-center">
              <SearchTyping />
            </div>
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
          <div className="container sec-rel">
            <DragSticker className="sticker-mint ds-end1">you got this</DragSticker>
            <DragSticker className="sticker-blue ds-end2">see you tomorrow</DragSticker>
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
