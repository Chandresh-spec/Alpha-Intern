// Calendar-style activity grid: 53 weeks × 7 days, newest week on the right.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const key = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const levelFor = (n) => (n <= 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4);

/** Builds weeks of { date, count } ending today. */
export function buildWeeks(activity, today = new Date()) {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - end.getDay() - 52 * 7);
  const weeks = [];
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      days.push(date > end ? null : { date, count: activity[key(date)] || 0 });
    }
    weeks.push(days);
  }
  return weeks;
}

export default function Heatmap({ activity, today }) {
  const weeks = buildWeeks(activity || {}, today);
  const labels = weeks.map((w, i) => {
    const first = w.find(Boolean);
    if (!first) return "";
    const prev = i > 0 ? weeks[i - 1].find(Boolean) : null;
    return !prev || prev.date.getMonth() !== first.date.getMonth() ? MONTHS[first.date.getMonth()] : "";
  });

  return (
    <div className="heat">
      <div className="heat-scroll">
        <div className="heat-grid" style={{ "--weeks": weeks.length }}>
          <div className="heat-days" aria-hidden="true">
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>
          <div className="heat-body">
            <div className="heat-months" aria-hidden="true">
              {labels.map((l, i) => (
                <span key={i}>{l}</span>
              ))}
            </div>
            <div className="heat-cells" role="img" aria-label="Learning activity over the last year">
              {weeks.map((w, i) => (
                <div className="heat-week" key={i}>
                  {w.map((d, j) =>
                    d ? (
                      <span
                        key={j}
                        className={`cell l${levelFor(d.count)}`}
                        title={`${d.count ? `${d.count} done` : "Nothing done"} on ${d.date.toDateString()}`}
                      />
                    ) : (
                      <span key={j} className="cell empty" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="heat-legend" aria-hidden="true">
        Less
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`cell l${l}`} />
        ))}
        More
      </div>
    </div>
  );
}
