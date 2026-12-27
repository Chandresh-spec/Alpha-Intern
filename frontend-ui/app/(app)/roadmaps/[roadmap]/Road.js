import { Icon } from "../../../components/Icons";

/*
  The roadmap drawn as a road: a stop for every module, joined by a winding road.
  Stops before you are done (green), you stand on the current one, the rest are ahead.
  Wide screens get the winding version; phones get a straight road down the left.
*/
const W = 600, GAP = 200, TOP = 120, X = [150, 450];

function stopState(i, cur) {
  return i < cur ? "done" : i === cur ? "current" : "ahead";
}

function Stop({ i, step, state, avatar, selected, onSelect, side }) {
  return (
    <>
      <button
        type="button"
        className={`stop stop-${state} ${selected ? "is-selected" : ""}`}
        onClick={() => onSelect(i)}
        aria-label={`Module ${i + 1}: ${step.title}`}
      >
        {state === "current" && <span className="stop-here">You&apos;re here</span>}
        <span className="stop-dot">
          {state === "done" ? <Icon name="check" size={22} strokeWidth={2.6} /> : state === "current" ? avatar : i + 1}
        </span>
      </button>
      <button type="button" className={`stop-card stop-card-${side} stop-card-${state} ${selected ? "is-selected" : ""}`} onClick={() => onSelect(i)}>
        <span className="stop-card-num">Module {i + 1}</span>
        <b>{step.title}</b>
        <span className="stop-card-meta">
          {state === "done" ? "Completed" : `${step.sheetsDone}/${step.sheetObjs.length} sheets`}
        </span>
      </button>
    </>
  );
}

export default function Road({ steps, cur, avatar, selected, onSelect }) {
  const n = steps.length;
  const pts = steps.map((_, i) => [X[i % 2], TOP + i * GAP]);
  const end = [X[n % 2], TOP + n * GAP];
  const H = end[1] + 80;
  const all = [[W / 2, 0], ...pts, end];
  const seg = (a, b) => `M${a[0]},${a[1]} C${a[0]},${(a[1] + b[1]) / 2} ${b[0]},${(a[1] + b[1]) / 2} ${b[0]},${b[1]}`;
  const segs = all.slice(1).map((b, k) => ({ d: seg(all[k], b), travelled: k <= cur }));
  const pos = ([x, y]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

  return (
    <div className="road-wrap">
      {/* winding road, wide screens */}
      <div className="road" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="road-svg" aria-hidden="true">
          {segs.map((s, k) => <path key={`e${k}`} d={s.d} className="road-edge" />)}
          {segs.map((s, k) => <path key={`r${k}`} d={s.d} className="road-surface" />)}
          {segs.map((s, k) => <path key={`l${k}`} d={s.d} className={`road-line ${s.travelled ? "travelled" : ""}`} />)}
        </svg>
        <span className="road-start" style={pos([W / 2, 0])}>Start</span>
        {steps.map((step, i) => {
          const state = stopState(i, cur);
          return (
            <div key={i} className="road-stop" style={pos(pts[i])}>
              <Stop i={i} step={step} state={state} avatar={avatar} selected={selected === i} onSelect={onSelect} side={i % 2 ? "left" : "right"} />
            </div>
          );
        })}
        <div className={`road-stop road-finish ${cur >= n ? "reached" : ""}`} style={pos(end)}>
          <span className="stop-dot"><Icon name="flag" size={22} /></span>
          <span className={`finish-label finish-${n % 2 ? "left" : "right"}`}>{cur >= n ? "Roadmap complete" : "Finish"}</span>
        </div>
      </div>

      {/* straight road, phones */}
      <ol className="road-straight">
        {steps.map((step, i) => {
          const state = stopState(i, cur);
          return (
            <li key={i} className={`rs-row rs-${state} ${i < cur ? "rs-travelled" : ""}`}>
              <Stop i={i} step={step} state={state} avatar={avatar} selected={selected === i} onSelect={onSelect} side="right" />
            </li>
          );
        })}
        <li className={`rs-row rs-end ${cur >= n ? "reached" : ""}`}>
          <span className="stop"><span className="stop-dot"><Icon name="flag" size={18} /></span></span>
          <span className="finish-label">{cur >= n ? "Roadmap complete" : "Finish"}</span>
        </li>
      </ol>
    </div>
  );
}
