export const STORAGE_KEY = "poteza-progress-v1";
export const DAY = 86400000;
export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const previousDay = (date = new Date()) => {
  const d = new Date(date);
  d.setDate(d.getDate() - 1);
  return dateKey(d);
};
export const initialState = () => ({
  version: 1,
  xp: 0,
  days: {},
  records: {},
  mistakes: {},
  favorites: [],
  course: "french",
  goal: 50,
  side: "b",
  sound: false,
});
export function readState(storage) {
  try {
    return (
      validateState(JSON.parse(storage.getItem(STORAGE_KEY))) || initialState()
    );
  } catch {
    return initialState();
  }
}
export function validateState(data) {
  if (
    !data ||
    data.version !== 1 ||
    typeof data.records !== "object" ||
    !data.records ||
    Array.isArray(data.records) ||
    !data.days ||
    typeof data.days !== "object" ||
    Array.isArray(data.days)
  )
    return null;
  const result = initialState();
  result.xp = Number.isFinite(data.xp)
    ? Math.min(1e8, Math.max(0, data.xp))
    : 0;
  for (const [id, r] of Object.entries(data.records)) {
    if (
      /^[a-z0-9-]{1,60}$/.test(id) &&
      r &&
      Number.isFinite(r.count) &&
      Number.isFinite(r.due) &&
      Number.isFinite(r.accuracy)
    ) {
      result.records[id] = {
        count: Math.max(0, Math.floor(r.count)),
        due: r.due,
        accuracy: Math.max(0, Math.min(100, r.accuracy)),
        interval: Number.isFinite(r.interval)
          ? Math.max(1, Math.min(60, r.interval))
          : 1,
        last: Number.isFinite(r.last) ? r.last : 0,
      };
    }
  }
  for (const [key, val] of Object.entries(data.days)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(val) && val >= 0)
      result.days[key] = Math.min(1e7, val);
  }
  result.favorites = Array.isArray(data.favorites)
    ? [
        ...new Set(
          data.favorites.filter(
            (v) => typeof v === "string" && /^[a-z0-9-]{1,60}$/.test(v),
          ),
        ),
      ]
    : [];
  if (data.mistakes && typeof data.mistakes === "object") {
    for (const [id, n] of Object.entries(data.mistakes))
      if (/^[a-z0-9-]{1,60}$/.test(id) && Number.isFinite(n) && n > 0)
        result.mistakes[id] = n;
  }
  result.course = ["french", "caro"].includes(data.course)
    ? data.course
    : "french";
  result.side = ["b", "w", "both"].includes(data.side) ? data.side : "b";
  result.goal = [30, 50, 100].includes(data.goal) ? data.goal : 50;
  result.sound = data.sound === true;
  return result;
}
export function streak(state, now = new Date()) {
  let d = new Date(now),
    count = 0;
  if (!state.days[dateKey(d)]) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 36600 && state.days[dateKey(d)]; i++) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
export function complete(
  state,
  id,
  { errors = 0, hints = 0, correct = 1 },
  now = new Date(),
) {
  const old = state.records[id];
  const accuracy = Math.round((100 * correct) / Math.max(1, correct + errors));
  const clean = errors === 0 && hints === 0;
  const interval = clean
    ? Math.min(60, old ? Math.max(3, old.interval * 2.2) : 1)
    : 1;
  const xp = (old ? 15 : 30) + (clean ? 10 : 0);
  state.records[id] = {
    count: (old?.count || 0) + 1,
    accuracy,
    interval,
    due: now.getTime() + interval * DAY,
    last: now.getTime(),
  };
  state.xp += xp;
  state.days[dateKey(now)] = (state.days[dateKey(now)] || 0) + xp;
  if (errors > 0 || hints > 0)
    state.mistakes[id] = (state.mistakes[id] || 0) + errors + hints;
  else delete state.mistakes[id];
  return { xp, accuracy, clean };
}
export function moveLabel(ply, san) {
  return `${Math.floor(ply / 2) + 1}${ply % 2 ? "..." : "."} ${san}`;
}
export function safeText(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
