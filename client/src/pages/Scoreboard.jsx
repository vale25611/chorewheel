import { useState, useEffect } from "react";
import { Link } from "react-router";
import { getScoreboard } from "../api";

export default function Scoreboard() {
  const [scores, setScores] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getScoreboard()
      .then(setScores)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>Scoreboard</h1>
      <p className="subtitle">Who's actually pulling their weight, across every week.</p>

      {error && <p className="error">{error}</p>}

      {scores.length === 0 ? (
        <p>No roommates yet.</p>
      ) : (
        <ol className="scoreboard">
          {scores.map((score, i) => {
            const percent = score.total === 0 ? 0 : Math.round((score.done / score.total) * 100);
            return (
              <li key={score.id} className={i === 0 && score.done > 0 ? "leader" : ""}>
                <span className="rank">{i + 1}</span>
                <div className="score-info">
                  <Link to={`/people/${score.id}`}>{score.name}</Link>
                  <div className="bar">
                    <div className="bar-fill" style={{ width: `${percent}%` }} />
                  </div>
                </div>
                <span className="score">
                  <strong>{score.done}</strong> / {score.total} done
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
