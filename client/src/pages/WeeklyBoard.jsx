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

  // which roommate the wheel is picking for the selected chore, or null when it isn't
  const [pick, setPick] = useState(null);
  const [message, setMessage] = useState("");

  // after a week spin, let the wheel turn for 1 second before the cards show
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
      setMessage("");
    } catch (err) {
      setError(err.message);
    }
  }

  // spin the wheel of roommates; whoever lands under the pointer gets the chosen chore
  async function handlePick() {
    if (!choreId) {
      setError("pick a chore first, then spin");
      return;
    }
    setError("");
    setMessage("");

    // load the latest roommates, chores and assignments first, so the wheel never
    // picks someone (or something) that was deleted after this page opened
    let latestPeople, latestChores, latestAssignments;
    try {
      [latestPeople, latestChores, latestAssignments] = await Promise.all([
        getPeople(),
        getChores(),
        getAssignments(week),
      ]);
    } catch (err) {
      setError(err.message);
      return;
    }
    setPeople(latestPeople);
    setChores(latestChores);
    setAssignments(latestAssignments);

    if (!latestChores.some((c) => c.id === Number(choreId))) {
      setChoreId("");
      setError("that chore was deleted, pick another one");
      return;
    }
    if (latestAssignments.some((a) => a.choreId === Number(choreId))) {
      setChoreId("");
      setError("that chore is already assigned this week");
      return;
    }
    if (latestPeople.length === 0) {
      setError("add a roommate first");
      return;
    }

    const index = Math.floor(Math.random() * latestPeople.length);
    setPick({ index });

    // 1 second of spinning, then a short pause on the winner
    await new Promise((resolve) => setTimeout(resolve, 1600));

    try {
      const winner = latestPeople[index];
      const assignment = await createAssignment({
        personId: winner.id,
        choreId,
        weekStart: week,
      });
      setAssignments([...latestAssignments, assignment]);
      setChoreId("");
      setError("");
      setMessage(`The wheel picked ${winner.name} for ${assignment.chore.name}!`);
    } catch (err) {
      setError(err.message);
    }
    setPick(null);
  }

  async function handleSpin() {
    try {
      const created = await rotateWeek(week);
      setAssignments(created);
      setSpinning(true);
      setError("");
      setMessage("");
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

  // while picking, the wheel shows roommates; otherwise it shows this week's assignments
  let slices;
  let spinTo = null;
  if (pick) {
    slices = people.map((p) => ({ key: p.id, title: p.name, subtitle: "", done: false }));
    // turn 3 full times, then stop with the winner's slice under the pointer at the top
    const size = 360 / people.length;
    spinTo = 1080 + 360 - (pick.index + 0.5) * size;
  } else {
    slices = assignments.map((a) => ({
      key: a.id,
      title: a.chore.name,
      subtitle: a.person.name,
      done: a.done,
    }));
    if (spinning) spinTo = 1080;
  }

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
        <button type="submit" disabled={pick !== null}>
          Assign
        </button>
        <button type="button" className="pick" onClick={handlePick} disabled={pick !== null}>
          {pick ? "Spinning…" : "Spin for a roommate"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {message && <p className="picked">{message}</p>}

      {loaded && assignments.length === 0 && !pick && (
        <div className="spin">
          <p>Nothing assigned yet this week. Spin the wheel to rotate last week's chores.</p>
          <button onClick={handleSpin}>Spin the wheel</button>
        </div>
      )}

      {slices.length > 0 && <ChoreWheel slices={slices} spinTo={spinTo} />}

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
// One slice per item. Angles are in degrees, clockwise from the top.
const RADIUS = 100;

function pointAt(angle, radius) {
  const rad = (angle * Math.PI) / 180;
  return [radius * Math.sin(rad), -radius * Math.cos(rad)];
}

// cut long names so they fit inside a slice
function shorten(text, max) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

// slices: [{ key, title, subtitle, done }]
// spinTo: how many degrees to turn (null = stand still)
function ChoreWheel({ slices, spinTo }) {
  const size = 360 / slices.length;

  return (
    <div className="wheel">
      <svg
        viewBox="-110 -122 220 232"
        role="img"
        aria-label={`Chore wheel: ${slices
          .map((s) => [s.title, s.subtitle, s.done ? "done" : ""].filter(Boolean).join(", "))
          .join("; ")}`}
      >
        <g
          className={spinTo === null ? "wheel-slices" : "wheel-slices spinning"}
          style={spinTo === null ? undefined : { "--spin-to": `${spinTo}deg` }}
        >
          {slices.map((s, i) => {
            const start = i * size;
            const end = start + size;
            const middle = start + size / 2;

            // navy and orange take turns; done chores are teal like the done cards.
            // With an odd number of slices the last one is rust so two navy slices never touch.
            let color = i % 2 === 0 ? "navy" : "orange";
            if (i === slices.length - 1 && i % 2 === 0 && i > 0) color = "rust";
            if (s.done) color = "teal";

            const [x1, y1] = pointAt(start, RADIUS);
            const [x2, y2] = pointAt(end, RADIUS);

            // text runs along the slice from the center out; flip it on the left half so it isn't upside down
            const flip = middle > 180;
            const turn = flip ? middle + 90 : middle - 90;
            const x = flip ? -60 : 60;

            return (
              <g key={s.key} className={`slice slice-${color}`}>
                {slices.length === 1 ? (
                  <circle r={RADIUS} />
                ) : (
                  <path d={`M 0 0 L ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 0 1 ${x2} ${y2} Z`} />
                )}
                <text
                  transform={`rotate(${turn})`}
                  x={x}
                  y={s.subtitle ? "-2" : "3"}
                  textAnchor="middle"
                >
                  <tspan className="slice-chore">
                    {s.done ? "✓ " : ""}
                    {shorten(s.title, 14)}
                  </tspan>
                  {s.subtitle && (
                    <tspan className="slice-person" x={x} dy="11">
                      {shorten(s.subtitle, 12)}
                    </tspan>
                  )}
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
