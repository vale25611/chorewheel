// The Monday of the week a date falls in, as "YYYY-MM-DD".
// Every assignment is saved with this date as its weekStart.
export function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday, 1 = Monday ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// The API sends weekStart back as "2026-12-07T00:00:00.000Z".
// Keep just the date part so the time zone can't shift it a day.
export function formatWeek(weekStart) {
  return weekStart.slice(0, 10);
}
