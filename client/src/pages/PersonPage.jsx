import { useState, useEffect } from "react";
import { useParams, Link } from "react-router";
import { getPerson } from "../api";
import { formatWeek } from "../week";

export default function PersonPage() {
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getPerson(id)
      .then(setPerson)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!person) return <p>Loading…</p>;

  const doneCount = person.assignments.filter((a) => a.done).length;

  return (
    <section>
      <Link to="/people">← All roommates</Link>
      <h1>{person.name}</h1>
      <p className="subtitle">
        {doneCount} of {person.assignments.length} chores done
      </p>

      {person.assignments.length === 0 ? (
        <p>No chores assigned yet.</p>
      ) : (
        <ul className="list">
          {person.assignments.map((a) => (
            <li key={a.id} className={a.done ? "done" : ""}>
              <span>
                {a.done ? "✓ " : ""}
                {a.chore.name}
              </span>
              <span className="muted">Week of {formatWeek(a.weekStart)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
