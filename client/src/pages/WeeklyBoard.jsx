import { useState, useEffect } from "react";
import { Link } from "react-router";
import {
  getAssignments,
  getPeople,
  getChores,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  rotateWeek,
} from "../api";
import { getWeekStart } from "../week";

export default function WeeklyBoard() {
  const week = getWeekStart();
  const [assignments, setAssignments] = useState([]);
  const [people, setPeople] = useState([]);
  const [chores, setChores] = useState([]);
  const [personId, setPersonId] = useState("");
  const [choreId, setChoreId] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [spinning, setSpinning] = useState(false);

  // after a spin, let the wheel turn for 1 second before the cards show
  useEffect(() => {
    if (!spinning) return;
    const timer = setTimeout(() => setSpinning(false), 1000);
    return () => clearTimeout(timer);
  }, [spinning]);

  useEffect(() => {
    Promise.all([getAssignments(week), getPeople(), getChores()])
      .then(([a, p, c]) => {
        setAssignments(a);
        setPeople(p);
        setChores(c);
        setLoaded(true);
      })
      .catch((err) => setError(err.message));
  }, [week]);

  async function handleAssign(e) {
    e.preventDefault();
    try {
      const assignment = await createAssignment({ personId, choreId, weekStart: week });
      setAssignments([...assignments, assignment]);
      setChoreId("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSpin() {
    try {
      const created = await rotateWeek(week);
      setAssignments(created);
      setSpinning(true);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggle(assignment) {
    try {
      const updated = await updateAssignment(assignment.id, { done: !assignment.done });
      setAssignments(assignments.map((a) => (a.id === assignment.id ? updated : a)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteAssignment(id);
      setAssignments(assignments.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  // chores that nobody has this week yet
  const unassigned = chores.filter((c) => !assignments.some((a) => a.choreId === c.id));

  return (
    <section>
      <h1>This week</h1>
      <p className="subtitle">Week of {week}</p>

      <form onSubmit={handleAssign}>
        <select value={personId} onChange={(e) => setPersonId(e.target.value)}>
          <option value="">Roommate…</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select value={choreId} onChange={(e) => setChoreId(e.target.value)}>
          <option value="">Chore…</option>
          {unassigned.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit">Assign</button>
      </form>

      {error && <p className="error">{error}</p>}

      {loaded && assignments.length === 0 && (
        <div className="spin">
          <p>Nothing assigned yet this week. Spin the wheel to rotate last week's chores.</p>
          <button onClick={handleSpin}>Spin the wheel</button>
        </div>
      )}

      {assignments.length > 0 && <ChoreWheel assignments={assignments} spinning={spinning} />}

      {assignments.length === 0 ? (
        <p>
          Need more? Add <Link to="/people">roommates</Link> and{" "}
          <Link to="/chores">chores</Link> first.
        </p>
      ) : spinning ? null : (
        <ul className="board">
          {assignments.map((a) => (
            <li key={a.id} className={a.done ? "card done" : "card"}>
              <label>
                <input type="checkbox" checked={a.done} onChange={() => handleToggle(a)} />
                <span className="chore-name">{a.chore.name}</span>
              </label>
              <Link to={`/people/${a.person.id}`} className="who">
                {a.person.name}
              </Link>
              <button className="delete" onClick={() => handleDelete(a.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- the wheel ----------
// One slice per assignment. Angles are in degrees, clockwise from the top.
const RADIUS = 100;

function pointAt(angle, radius) {
  const rad = (angle * Math.PI) / 180;
  return [radius * Math.sin(rad), -radius * Math.cos(rad)];
}

// cut long names so they fit inside a slice
function shorten(text, max) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

function ChoreWheel({ assignments, spinning }) {
  const size = 360 / assignments.length;

  return (
    <div className="wheel">
      <svg
        viewBox="-110 -122 220 232"
        role="img"
        aria-label={`Chore wheel: ${assignments
          .map((a) => `${a.chore.name}, ${a.person.name}${a.done ? ", done" : ""}`)
          .join("; ")}`}
      >
        <g className={spinning ? "wheel-slices spinning" : "wheel-slices"}>
          {assignments.map((a, i) => {
            const start = i * size;
            const end = start + size;
            const middle = start + size / 2;

            // navy and orange take turns; done chores are teal like the done cards.
            // With an odd number of slices the last one is rust so two navy slices never touch.
            let color = i % 2 === 0 ? "navy" : "orange";
            if (i === assignments.length - 1 && i % 2 === 0 && i > 0) color = "rust";
            if (a.done) color = "teal";

            const [x1, y1] = pointAt(start, RADIUS);
            const [x2, y2] = pointAt(end, RADIUS);

            // text runs along the slice from the center out; flip it on the left half so it isn't upside down
            const flip = middle > 180;
            const turn = flip ? middle + 90 : middle - 90;
            const x = flip ? -60 : 60;

            return (
              <g key={a.id} className={`slice slice-${color}`}>
                {assignments.length === 1 ? (
                  <circle r={RADIUS} />
                ) : (
                  <path d={`M 0 0 L ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 0 1 ${x2} ${y2} Z`} />
                )}
                <text transform={`rotate(${turn})`} x={x} y="-2" textAnchor="middle">
                  <tspan className="slice-chore">
                    {a.done ? "✓ " : ""}
                    {shorten(a.chore.name, 14)}
                  </tspan>
                  <tspan className="slice-person" x={x} dy="11">
                    {shorten(a.person.name, 12)}
                  </tspan>
                </text>
              </g>
            );
          })}
        </g>
        <circle className="wheel-hub" r="12" />
        <polygon className="wheel-pointer" points="-10,-120 10,-120 0,-98" />
      </svg>
    </div>
  );
}
