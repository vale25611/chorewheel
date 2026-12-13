import { Routes, Route, NavLink } from "react-router";
import WeeklyBoard from "./pages/WeeklyBoard";
import ChoreList from "./pages/ChoreList";
import People from "./pages/People";
import PersonPage from "./pages/PersonPage";
import Scoreboard from "./pages/Scoreboard";

export default function App() {
  return (
    <>
      <header className="site-header">
        <NavLink to="/" className="logo">
          ChoreWheel
        </NavLink>
        <nav>
          <NavLink to="/" end>
            This week
          </NavLink>
          <NavLink to="/chores">Chores</NavLink>
          <NavLink to="/people">Roommates</NavLink>
          <NavLink to="/scoreboard">Scoreboard</NavLink>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<WeeklyBoard />} />
          <Route path="/chores" element={<ChoreList />} />
          <Route path="/people" element={<People />} />
          <Route path="/people/:id" element={<PersonPage />} />
          <Route path="/scoreboard" element={<Scoreboard />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
