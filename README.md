# ChoreWheel

A full-stack chore rotation app for shared homes. Add roommates and chores, spin the wheel each week to rotate who does what, mark chores done, and check the scoreboard to see who's pulling their weight.

React + React Router (Vite) · Express · PostgreSQL + Prisma 7. CSCI 39548 final project.

## What you need

- [Node.js](https://nodejs.org/) 20 or newer
- [PostgreSQL](https://www.postgresql.org/) running locally (on a Mac: `brew install postgresql` then `brew services start postgresql`)

## How to run it

### 1. Install

```bash
git clone <this repo>
cd chorewheel
cd server && npm install
cd ../client && npm install
```

### 2. Create the database

Open the Postgres shell (`psql postgres` on a Mac, or `sudo -u postgres psql` on Linux) and run:

```sql
CREATE USER prismauser WITH PASSWORD 'secret';
CREATE DATABASE chorewheel OWNER prismauser;
ALTER USER prismauser CREATEDB;
```

Pick your own username and password if you like; just use the same ones in the next step.

### 3. Set `DATABASE_URL`

Create a file called `server/.env` with one line:

```
DATABASE_URL="postgresql://prismauser:secret@localhost:5432/chorewheel?schema=public"
```

`.env` is in `.gitignore`, so your password never gets committed.

### 4. Create the tables

```bash
cd server
npx prisma migrate dev --name init
npx prisma generate
```

This creates the `Person`, `Chore` and `Assignment` tables and generates the Prisma client into `server/generated/prisma`.

### 5. Start the server and the client

Use two terminals.

```bash
# terminal 1: the API on http://localhost:3001
cd server
npm run dev
```

```bash
# terminal 2: the React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173. Vite forwards every `/api` request to the Express server, so both need to be running.

To browse the tables directly, run `npx prisma studio` inside `server/`.

## Pages

| Page | Path | What it does |
| --- | --- | --- |
| This week | `/` | This week's chores. Assign a chore, tick it done, or **Spin the wheel** to rotate last week's chores |
| Chores | `/chores` | Add and delete chores |
| Roommates | `/people` | Add and delete roommates |
| Roommate | `/people/:id` | One roommate's chores across every week |
| Scoreboard | `/scoreboard` | Chores done out of chores assigned, per roommate |

## API

Every week is identified by its Monday, written `YYYY-MM-DD` (for example `2026-12-07`).

| Method | Route | Body / query |
| --- | --- | --- |
| GET | `/api/people` | |
| GET | `/api/people/:id` | (includes their assignments) |
| POST | `/api/people` | `{ "name": "Maya" }` |
| PATCH | `/api/people/:id` | `{ "name": "Maya R." }` |
| DELETE | `/api/people/:id` | |
| GET | `/api/chores` | |
| POST | `/api/chores` | `{ "name": "Dishes" }` |
| PATCH | `/api/chores/:id` | `{ "name": "Dishes and counters" }` |
| DELETE | `/api/chores/:id` | |
| GET | `/api/assignments` | optional `?week=2026-12-07` |
| POST | `/api/assignments` | `{ "personId": 1, "choreId": 2, "weekStart": "2026-12-07" }` |
| PATCH | `/api/assignments/:id` | `{ "done": true }` |
| DELETE | `/api/assignments/:id` | |
| POST | `/api/rotate` | `{ "weekStart": "2026-12-14" }` |
| GET | `/api/scoreboard` | |

**How the wheel works:** `POST /api/rotate` finds the most recent earlier week that has assignments and gives each chore to the next roommate in the list (roommates sorted by id, wrapping around to the first). Chores nobody had that week, such as a newly added chore, are spread round-robin across roommates. The whole week is created in one transaction. It returns `409` if the week already has assignments, and `400` if there are no roommates or no chores yet.
