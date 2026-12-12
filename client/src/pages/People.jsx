import { useState, useEffect } from "react";
import { Link } from "react-router";
import { getPeople, createPerson, deletePerson } from "../api";

export default function People() {
  const [people, setPeople] = useState([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getPeople()
      .then(setPeople)
      .catch((err) => setError(err.message));
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    try {
      const person = await createPerson({ name });
      setPeople([...people, person]);
      setName("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deletePerson(id);
      setPeople(people.filter((p) => p.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Roommates</h1>

      <form onSubmit={handleAdd}>
        <input
          placeholder="Roommate's name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit">Add roommate</button>
      </form>

      {error && <p className="error">{error}</p>}

      {people.length === 0 ? (
        <p>No roommates yet. Add the first one above.</p>
      ) : (
        <ul className="list">
          {people.map((person) => (
            <li key={person.id}>
              <Link to={`/people/${person.id}`}>{person.name}</Link>
              <button className="delete" onClick={() => handleDelete(person.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
