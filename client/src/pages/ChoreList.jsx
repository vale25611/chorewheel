import { useState, useEffect } from "react";
import { getChores, createChore, deleteChore } from "../api";

export default function ChoreList() {
  const [chores, setChores] = useState([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getChores()
      .then(setChores)
      .catch((err) => setError(err.message));
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    try {
      const chore = await createChore({ name });
      setChores([...chores, chore]);
      setName("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteChore(id);
      setChores(chores.filter((c) => c.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Chores</h1>

      <form onSubmit={handleAdd}>
        <input
          placeholder="New chore, e.g. Dishes"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit">Add chore</button>
      </form>

      {error && <p className="error">{error}</p>}

      {chores.length === 0 ? (
        <p>No chores yet. Add the first one above.</p>
      ) : (
        <ul className="list">
          {chores.map((chore) => (
            <li key={chore.id}>
              <span>{chore.name}</span>
              <button className="delete" onClick={() => handleDelete(chore.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
