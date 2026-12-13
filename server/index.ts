import express from "express";
import { prisma } from "./lib/prisma";

const app = express();
app.use(express.json());
const PORT = 3001;

// ---------- WEEKS ----------
// A week is saved as the plain date of its Monday, e.g. "2026-12-07".
// We read "YYYY-MM-DD" as midnight UTC so the server's time zone can never
// shift it to the day before, and we reject anything that isn't a Monday.
function parseWeekStart(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== value) return null; // e.g. 2026-02-31
  if (date.getUTCDay() !== 1) return null; // 1 = Monday
  return date;
}

const WEEK_ERROR = "weekStart must be a Monday written as YYYY-MM-DD";

// ---------- PEOPLE ----------

app.get("/api/people", async (req, res) => {
  const people = await prisma.person.findMany({ orderBy: { name: "asc" } });
  res.json(people);
});

// one person + their chores (for the "page per roommate")
app.get("/api/people/:id", async (req, res) => {
  const person = await prisma.person.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      assignments: { include: { chore: true }, orderBy: { weekStart: "desc" } },
    },
  });
  if (!person) {
    res.status(404).json({ error: "person not found" });
    return;
  }
  res.json(person);
});

app.post("/api/people", async (req, res) => {
  const { name } = req.body;
  if (!name) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const person = await prisma.person.create({ data: { name } });
  res.status(201).json(person);
});

app.patch("/api/people/:id", async (req, res) => {
  const { name } = req.body;
  const person = await prisma.person.update({
    where: { id: Number(req.params.id) },
    data: { name },
  });
  res.json(person);
});

app.delete("/api/people/:id", async (req, res) => {
  await prisma.person.delete({ where: { id: Number(req.params.id) } });
  res.status(204).end();
});

// ---------- CHORES ----------

app.get("/api/chores", async (req, res) => {
  const chores = await prisma.chore.findMany({ orderBy: { name: "asc" } });
  res.json(chores);
});

app.post("/api/chores", async (req, res) => {
  const { name } = req.body;
  if (!name) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const chore = await prisma.chore.create({ data: { name } });
  res.status(201).json(chore);
});

app.patch("/api/chores/:id", async (req, res) => {
  const { name } = req.body;
  const chore = await prisma.chore.update({
    where: { id: Number(req.params.id) },
    data: { name },
  });
  res.json(chore);
});

app.delete("/api/chores/:id", async (req, res) => {
  await prisma.chore.delete({ where: { id: Number(req.params.id) } });
  res.status(204).end();
});

// ---------- ASSIGNMENTS ----------

// all assignments, or just one week: /api/assignments?week=2026-11-30
app.get("/api/assignments", async (req, res) => {
  const { week } = req.query;
  const weekStart = week ? parseWeekStart(week) : null;
  if (week && !weekStart) {
    res.status(400).json({ error: WEEK_ERROR });
    return;
  }
  const assignments = await prisma.assignment.findMany({
    where: weekStart ? { weekStart } : {},
    include: { person: true, chore: true },
    orderBy: [{ weekStart: "desc" }, { id: "asc" }],
  });
  res.json(assignments);
});

app.post("/api/assignments", async (req, res) => {
  const { personId, choreId, weekStart } = req.body;
  if (!personId || !choreId || !weekStart) {
    res.status(400).json({ error: "personId, choreId and weekStart are required" });
    return;
  }
  const week = parseWeekStart(weekStart);
  if (!week) {
    res.status(400).json({ error: WEEK_ERROR });
    return;
  }
  const assignment = await prisma.assignment.create({
    data: {
      personId: Number(personId),
      choreId: Number(choreId),
      weekStart: week,
    },
    include: { person: true, chore: true },
  });
  res.status(201).json(assignment);
});

// mark done / not done
app.patch("/api/assignments/:id", async (req, res) => {
  const { done } = req.body;
  const assignment = await prisma.assignment.update({
    where: { id: Number(req.params.id) },
    data: { done, doneAt: done ? new Date() : null },
    include: { person: true, chore: true },
  });
  res.json(assignment);
});

app.delete("/api/assignments/:id", async (req, res) => {
  await prisma.assignment.delete({ where: { id: Number(req.params.id) } });
  res.status(204).end();
});

// ---------- ROTATION (the wheel) ----------

// Make a week's assignments from the most recent earlier week:
// each chore moves to the next roommate (people sorted by id, wrapping around).
// Chores nobody had last week are spread round-robin across roommates.
app.post("/api/rotate", async (req, res) => {
  const weekStart = parseWeekStart(req.body.weekStart);
  if (!weekStart) {
    res.status(400).json({ error: WEEK_ERROR });
    return;
  }

  const people = await prisma.person.findMany({ orderBy: { id: "asc" } });
  const chores = await prisma.chore.findMany({ orderBy: { id: "asc" } });
  if (people.length === 0 || chores.length === 0) {
    res.status(400).json({ error: "add at least one roommate and one chore first" });
    return;
  }

  const alreadyAssigned = await prisma.assignment.count({ where: { weekStart } });
  if (alreadyAssigned > 0) {
    res.status(409).json({ error: "this week already has assignments" });
    return;
  }

  // the most recent week before this one that has any assignments
  const lastWeek = await prisma.assignment.findFirst({
    where: { weekStart: { lt: weekStart } },
    orderBy: { weekStart: "desc" },
  });
  const previous = lastWeek
    ? await prisma.assignment.findMany({ where: { weekStart: lastWeek.weekStart } })
    : [];

  let nextNew = 0; // round-robin counter for chores that weren't assigned last week
  const plan = chores.map((chore) => {
    const before = previous.find((a) => a.choreId === chore.id);
    let person;
    if (before) {
      const index = people.findIndex((p) => p.id === before.personId);
      person = people[(index + 1) % people.length];
    } else {
      person = people[nextNew % people.length];
      nextNew++;
    }
    return { personId: person.id, choreId: chore.id, weekStart };
  });

  // all of the week's assignments are saved together, or none are
  const assignments = await prisma.$transaction(
    plan.map((data) =>
      prisma.assignment.create({ data, include: { person: true, chore: true } })
    )
  );
  res.status(201).json(assignments);
});

// ---------- SCOREBOARD ----------

// each roommate with how many chores they finished out of how many they had, across all weeks
app.get("/api/scoreboard", async (req, res) => {
  const people = await prisma.person.findMany({
    include: { assignments: { select: { done: true } } },
  });
  const scores = people.map((person) => ({
    id: person.id,
    name: person.name,
    done: person.assignments.filter((a) => a.done).length,
    total: person.assignments.length,
  }));
  scores.sort((a, b) => b.done - a.done || a.name.localeCompare(b.name));
  res.json(scores);
});

// ---------- ERRORS ----------
// turns Prisma errors into readable JSON instead of crashing
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err.code === "P2025") {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (err.code === "P2002") {
    res.status(409).json({ error: "that chore is already assigned this week" });
    return;
  }
  if (err.code === "P2003") {
    res.status(400).json({ error: "that person or chore doesn't exist" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "something went wrong" });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));