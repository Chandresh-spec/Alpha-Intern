// A small row of module dots joined by a line: done, current, still to go.
export default function PathMap({ steps, current, size = "sm" }) {
  return (
    <ol className={`pathmap pathmap-${size}`} aria-hidden="true">
      {steps.map((st, i) => (
        <li key={i} className={st.isDone ? "done" : i === current ? "current" : ""} />
      ))}
    </ol>
  );
}
