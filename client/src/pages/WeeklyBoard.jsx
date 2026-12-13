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

      {assignments.length === 0 ? (
        <p>
          Need more? Add <Link to="/people">roommates</Link> and{" "}
          <Link to="/chores">chores</Link> first.
        </p>
      ) : (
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
