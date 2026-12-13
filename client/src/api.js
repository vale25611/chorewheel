import axios from "axios";

const api = axios.create({ baseURL: "/api" });

// turn axios errors into the { error } message our Express server sends back
api.interceptors.response.use(
  (res) => res,
  (err) => {
    throw new Error(err.response?.data?.error || err.message);
  }
);

// ---------- people (roommates) ----------
export const getPeople = () => api.get("/people").then((res) => res.data);
export const getPerson = (id) => api.get(`/people/${id}`).then((res) => res.data);
export const createPerson = (data) => api.post("/people", data).then((res) => res.data);
export const updatePerson = (id, data) =>
  api.patch(`/people/${id}`, data).then((res) => res.data);
export const deletePerson = (id) => api.delete(`/people/${id}`);

// ---------- chores ----------
export const getChores = () => api.get("/chores").then((res) => res.data);
export const createChore = (data) => api.post("/chores", data).then((res) => res.data);
export const updateChore = (id, data) =>
  api.patch(`/chores/${id}`, data).then((res) => res.data);
export const deleteChore = (id) => api.delete(`/chores/${id}`);

// ---------- assignments ----------
export const getAssignments = (week) =>
  api.get("/assignments", { params: week ? { week } : {} }).then((res) => res.data);
export const createAssignment = (data) =>
  api.post("/assignments", data).then((res) => res.data);
export const updateAssignment = (id, data) =>
  api.patch(`/assignments/${id}`, data).then((res) => res.data);
export const deleteAssignment = (id) => api.delete(`/assignments/${id}`);

// ---------- rotation (the wheel) ----------
export const rotateWeek = (weekStart) =>
  api.post("/rotate", { weekStart }).then((res) => res.data);

// ---------- scoreboard ----------
export const getScoreboard = () => api.get("/scoreboard").then((res) => res.data);
