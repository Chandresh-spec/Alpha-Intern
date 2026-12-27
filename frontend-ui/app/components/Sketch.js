// Hand-drawn style illustrations. Plain static SVG: no animation anywhere.
// The wobbly pen look comes from an SVG displacement filter; fills use a hatch pattern.

// Chalk on a dark board, to match the site.
const INK = "#d4d9e4";
const SKY = "rgba(74, 144, 226, 0.16)";
const PEACH = "rgba(242, 166, 90, 0.16)";
const PAPER = "#1b1b20";
const BLUE = "#4a90e2";
const ORANGE = "#f08c3a";

const ink = { stroke: INK, strokeWidth: 2.2, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
const pen = (color, w = 2.4) => ({ stroke: color, strokeWidth: w, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" });

export const rr = (x, y, w, h, k = 6) =>
  `M${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${y + h - k}Q${x + w},${y + h} ${x + w - k},${y + h}H${x + k}Q${x},${y + h} ${x},${y + h - k}V${y + k}Q${x},${y} ${x + k},${y}Z`;

const pent = (cx, cy, s, rot = 0) =>
  Array.from({ length: 5 }, (_, i) => {
    const a = ((rot - 90 + i * 72) * Math.PI) / 180;
    return `${(cx + s * Math.cos(a)).toFixed(1)},${(cy + s * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

/** Render once per page: filters and hatch patterns the other sketches point at. */
export function SketchDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="sk-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="sk-rough-sm" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id="sk-hatch-blue" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#7fa9e6" strokeWidth="1.5" />
        </pattern>
        <pattern id="sk-hatch-orange" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#f2a65a" strokeWidth="1.5" />
        </pattern>
      </defs>
    </svg>
  );
}

function Shape({ d, tone = "blue", sw = 2.2 }) {
  const fill = tone === "orange" ? PEACH : tone === "white" ? PAPER : SKY;
  return (
    <>
      <path d={d} fill={fill} />
      {tone !== "white" && <path d={d} fill={`url(#sk-hatch-${tone})`} />}
      <path d={d} {...ink} strokeWidth={sw} />
    </>
  );
}

/** A student's desk at night: one sheet open on the laptop, books, chai, sticky notes. */
// "narrow" crops to the desk itself (no window) so it can be drawn bigger on phones.
export function SketchDesk({ narrow = false }) {
  return (
    <svg
      className={`sk-flow ${narrow ? "sk-flow-narrow" : "sk-flow-wide"}`}
      viewBox={narrow ? "280 30 890 390" : "0 0 1200 420"}
      aria-hidden={narrow ? true : undefined}
      role="img"
      aria-label="A student's desk at night: a laptop with one learning sheet open and three items ticked, a desk lamp, a stack of DSA, OS and DBMS books, a mug of chai and sticky notes on the wall."
    >
      {/* lamp light, kept outside the wobble so it stays soft */}
      <path d="M368,172 L292,332 H560 L414,172 Z" fill="rgba(242, 166, 90, 0.07)" />

      <g filter="url(#sk-rough)">
        {/* window with the moon */}
        <path d={rr(90, 40, 210, 150, 6)} fill="rgba(74, 144, 226, 0.06)" {...ink} />
        <path d="M195,40 V190 M90,115 H300" {...ink} strokeWidth="1.8" />
        <circle cx="142" cy="76" r="17" fill={PEACH} {...pen(ORANGE, 2)} />
        <path d="M134,72 a3,3 0 1 0 0.1,0 M148,84 a2,2 0 1 0 0.1,0" {...pen(ORANGE, 1.6)} />
        <path d="M245,62 v12 M239,68 h12 M262,146 v9 M257.5,150.5 h9 M118,150 v9 M113.5,154.5 h9" {...pen(BLUE, 2)} />

        {/* sticky notes on the wall */}
        <path d={rr(900, 46, 124, 92, 2)} fill="#fde68a" transform="rotate(-4 962 92)" />
        <path d={rr(1036, 70, 112, 86, 2)} fill="#ff8fc4" transform="rotate(5 1092 113)" />
        <circle cx="962" cy="54" r="4" fill={ORANGE} />
        <circle cx="1092" cy="78" r="4" fill={BLUE} />

        {/* desk */}
        <Shape d={rr(70, 332, 1060, 14, 3)} tone="white" />
        <path d="M112,346 V408 M1088,346 V408" {...ink} strokeWidth="2.6" />

        {/* lamp */}
        <path d="M296,332 Q330,308 364,332 Z" fill={PEACH} {...ink} />
        <path d="M330,318 L288,232 L356,160" {...ink} strokeWidth="2.6" />
        <circle cx="288" cy="232" r="5" fill={PAPER} {...ink} strokeWidth="1.8" />
        <Shape d="M340,132 L428,150 L414,184 L330,166 Z" tone="orange" />

        {/* laptop with one sheet open */}
        <Shape d={rr(440, 118, 320, 198, 10)} />
        <path d={rr(454, 132, 292, 170, 5)} fill={PAPER} {...ink} strokeWidth="1.6" />
        <path d="M472,152 H604" {...pen(BLUE, 3.2)} />
        <path d={rr(472, 166, 200, 8, 4)} {...ink} strokeWidth="1.4" />
        <path d={rr(472, 166, 126, 8, 4)} fill={BLUE} />
        {[0, 1, 2, 3].map((i) => {
          const y = 190 + i * 26;
          return (
            <g key={i}>
              <path d={rr(474, y, 14, 14, 2)} {...ink} strokeWidth="1.6" />
              <path d={`M500,${y + 7} H${708 - i * 34}`} {...ink} strokeWidth="1.6" />
              {i < 3 && <path d={`M475,${y + 6} l5,6 l10,-14`} {...pen(BLUE, 2.6)} />}
            </g>
          );
        })}
        <Shape d="M428,316 H772 L792,332 H408 Z" />

        {/* books */}
        <Shape d={rr(830, 300, 162, 32, 4)} />
        <Shape d={rr(842, 268, 140, 32, 4)} tone="orange" />
        <Shape d={rr(836, 236, 152, 32, 4)} tone="white" />

        {/* chai */}
        <Shape d="M1012,268 H1062 V318 Q1062,332 1048,332 H1026 Q1012,332 1012,318 Z" tone="white" />
        <path d="M1062,280 Q1086,282 1084,298 Q1082,314 1062,312" {...ink} />
        <path d="M1028,256 c-9,-10 9,-16 0,-28 M1046,256 c-9,-10 9,-16 0,-28" {...pen(INK, 1.8)} opacity="0.7" />

        {/* notes and arrows */}
        <path d="M548,70 C508,74 500,96 512,112 M501,104 L512,114 L520,101" {...pen(ORANGE, 2.2)} />
        <path d="M1104,232 C1104,250 1092,262 1074,266 M1083,258 L1073,266 L1084,273" {...pen(ORANGE, 2.2)} />

        {/* bits */}
        <polygon points={pent(640, 380, 9, 10)} fill={PEACH} {...pen(ORANGE, 2)} />
        <polygon points={pent(820, 60, 8, 30)} fill={PEACH} {...pen(ORANGE, 2)} />
        <circle cx="360" cy="60" r="6" {...pen(BLUE, 2)} />
        <circle cx="980" cy="388" r="5" {...ink} />
        <path d="M200,388 c8,-10 14,6 22,-4 s14,6 22,-4 s14,6 22,-4" {...pen(BLUE, 2.4)} />
      </g>

      <g className="sk-text" textAnchor="middle">
        <text x="680" y="64" className="sk-text-accent">one sheet open. not 43 tabs.</text>
        <text x="1118" y="222" className="sk-text-accent">chai #3</text>
        <text x="911" y="258" className="sk-book">DSA</text>
        <text x="912" y="290" className="sk-book">OS</text>
        <text x="911" y="322" className="sk-book">DBMS</text>
        <g transform="rotate(-4 962 92)">
          <text x="962" y="88" className="sk-dark">mock test</text>
          <text x="962" y="116" className="sk-dark">sat!!</text>
        </g>
        <g transform="rotate(5 1092 113)">
          <text x="1092" y="110" className="sk-dark">don&apos;t skip</text>
          <text x="1092" y="136" className="sk-dark">DP :(</text>
        </g>
      </g>
    </svg>
  );
}

const P = { stroke: "currentColor", strokeWidth: 1.8, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
const HATCH = "url(#sk-hatch-blue)";

const DOODLES = {
  dsa: (
    <>
      <path d="M22,10 L12,24 M22,10 L32,24 M12,24 L7,37 M12,24 L17,37" {...P} />
      <circle cx="22" cy="10" r="5.5" fill={HATCH} />
      <circle cx="22" cy="10" r="5.5" {...P} />
      <circle cx="12" cy="24" r="4.5" className="sd-hole" {...P} />
      <circle cx="32" cy="24" r="4.5" className="sd-hole" {...P} />
      <circle cx="7" cy="37" r="3.5" className="sd-hole" {...P} />
      <circle cx="17" cy="37" r="3.5" className="sd-hole" {...P} />
    </>
  ),
  oops: (
    <>
      <path d="M8,6 H36 V16 H8 Z" fill={HATCH} />
      <path d={rr(8, 6, 28, 32, 3)} {...P} />
      <path d="M8,16 H36 M13,23 H30 M13,30 H25" {...P} />
    </>
  ),
  cn: (
    <>
      <path d="M22,10 L10,32 M22,10 L34,32 M10,32 H34" {...P} strokeDasharray="3 3" />
      <circle cx="22" cy="10" r="5" fill={HATCH} />
      <circle cx="22" cy="10" r="5" {...P} />
      <circle cx="10" cy="32" r="5" className="sd-hole" {...P} />
      <circle cx="34" cy="32" r="5" className="sd-hole" {...P} />
    </>
  ),
  os: (
    <>
      <path d={rr(12, 12, 20, 20, 3)} fill={HATCH} />
      <path d={rr(12, 12, 20, 20, 3)} {...P} />
      <path d="M17,6 V12 M22,6 V12 M27,6 V12 M17,32 V38 M22,32 V38 M27,32 V38 M6,17 H12 M6,22 H12 M6,27 H12 M32,17 H38 M32,22 H38 M32,27 H38" {...P} />
    </>
  ),
  dbms: (
    <>
      <path d="M9,11 V33 A13,5 0 0 0 35,33 V11 A13,5 0 0 1 9,11 Z" fill={HATCH} />
      <ellipse cx="22" cy="11" rx="13" ry="5" {...P} />
      <path d="M9,11 V33 A13,5 0 0 0 35,33 V11 M9,22 A13,5 0 0 0 35,22" {...P} />
    </>
  ),
  "system-design": (
    <>
      <path d={rr(5, 6, 16, 12, 2)} fill={HATCH} />
      <path d={rr(5, 6, 16, 12, 2)} {...P} />
      <path d={rr(23, 26, 16, 12, 2)} {...P} />
      <path d="M13,18 V32 H23 M19,28 L23,32 L19,36" {...P} />
      <circle cx="34" cy="11" r="3" {...P} />
    </>
  ),
};

export function SubjectDoodle({ id }) {
  return (
    <svg viewBox="0 0 44 44" className="l-doodle" aria-hidden="true">
      <g filter="url(#sk-rough-sm)">{DOODLES[id]}</g>
    </svg>
  );
}

export function Underline() {
  return (
    <svg className="sk-underline" viewBox="0 0 220 16" preserveAspectRatio="none" aria-hidden="true">
      <path d="M3,11 C45,4 95,14 140,7 S200,5 217,9" {...pen(ORANGE, 5)} />
    </svg>
  );
}

/** Points left, at whatever sits before it. */
export function ArrowLeft() {
  return (
    <svg className="sk-arrow" viewBox="0 0 100 50" aria-hidden="true">
      <path d="M92,40 C80,12 50,6 14,18 M27,8 L12,18 L26,27" {...pen("currentColor", 2.6)} />
    </svg>
  );
}

/** Curls down and to the left, onto what sits below it. */
export function ArrowDown() {
  return (
    <svg className="sk-arrow" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M50,6 C20,6 10,24 16,50 M7,40 L16,52 L25,42" {...pen("currentColor", 2.6)} />
    </svg>
  );
}

export function PaperPlane() {
  return (
    <svg className="sk-plane" viewBox="0 0 170 80" aria-hidden="true">
      <g filter="url(#sk-rough-sm)">
        <path d="M10,72 C40,42 62,76 96,34" {...P} strokeDasharray="5 6" />
        <path d="M100,26 L160,8 L128,62 L116,44 Z" fill={HATCH} />
        <path d="M100,26 L160,8 L128,62 L116,44 Z M116,44 L160,8 M116,44 L112,60 L124,52" {...P} />
      </g>
    </svg>
  );
}
