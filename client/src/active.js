import { useSyncExternalStore } from 'react';

// Which workout you're in the middle of, so the Workout tab can open it straight away.
// undefined: not known yet. null: none.
let id;
const listeners = new Set();

export const setActive = (value) => {
  if (value === id) return;
  id = value;
  listeners.forEach((tell) => tell());
};

// Call when a workout is finished, deleted or missing
export const clearActive = (gone) => { if (id === undefined || String(id) === String(gone)) setActive(null); };

const subscribe = (tell) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};
export const useActive = () => useSyncExternalStore(subscribe, () => id, () => id);

// An unfinished workout counts as "in progress" for this long
const RESUME_MS = 12 * 60 * 60 * 1000;
export const findActive = (workouts) => workouts.find((w) => !w.finished_at && Date.now() - new Date(w.started_at) < RESUME_MS);
