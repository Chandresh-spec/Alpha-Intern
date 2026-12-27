// One open spiral notebook: a student's week on the left, today's sheet on the right.

// Last 10 weeks, Monday to Sunday down each column. 0 = nothing, 3 = a lot.
const HEAT = "0120310012103120130020130120310102302101310120023112301030120213012300";

function Box({ done }) {
  return (
    <span className={`np-box${done ? " done" : ""}`} aria-hidden="true">
      {done && <i>✓</i>}
    </span>
  );
}

export default function NotebookPages() {
  return (
    <div className="nb" aria-label="A student's notebook: this week's plan and today's sheet">
      <div className="nb-spread">
        <section className="nb-page">
          <h3>This week</h3>
          <ul className="np-week">
            <li className="did"><b>Mon</b><s>arrays + hashing</s> ✓</li>
            <li className="did"><b>Tue</b><s>two pointers</s> ✓</li>
            <li><b>Wed</b>college fest, skip :)</li>
            <li><b>Thu</b>binary search</li>
            <li><b>Fri</b>OS: processes</li>
            <li><b>Sat</b>mock test (eek)</li>
            <li><b>Sun</b>revise + rest</li>
          </ul>
          <p className="np-aside">
            placements: <span className="np-circled">Aug 2027</span>
          </p>
        </section>

        <div className="nb-spiral" aria-hidden="true" />

        <section className="nb-page">
          <h3>Today: two pointers</h3>
          <ul className="np-list">
            <li className="did"><Box done /><s>watch the video</s></li>
            <li className="did"><Box done /><s>Valid Palindrome</s></li>
            <li className="did"><Box done /><s>3Sum</s></li>
            <li><Box /> Container With Most Water</li>
            <li><Box /> Trapping Rain Water <em>hard!</em></li>
          </ul>
          <p className="np-aside blue">tick only what you actually solved</p>
        </section>
      </div>

      <div className="nb-sticky">
        <b>days I showed up</b>
        <div className="np-heat" aria-hidden="true">
          {HEAT.padEnd(70, "0").slice(0, 70).split("").map((c, i) => (
            <span key={i} className={`h${c}`} />
          ))}
        </div>
        <span>18 this month, not bad for exams</span>
      </div>
    </div>
  );
}
