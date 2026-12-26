// Passes a workout you've just started straight to the log screen, so it opens without loading.
// Used once: coming back to the workout later loads it from the server as usual.
let waiting = null;

export const handOff = (workout, exercises) => { waiting = { workout, exercises }; };

export const takeHandOff = (id) => {
  const found = String(waiting?.workout.id) === String(id) ? waiting : null;
  waiting = null;
  return found;
};

// What's on the log screen but not saved to the server yet. Browsers store it on the device as you type,
// so it's still there if the phone closes the page while you rest. Kept until you finish or delete the workout.
const KEY = 'workout-log-drafts';
const LIMIT = 5; // only the workouts you touched last

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return []; // no storage here (the phone app), or it can't be read
  }
};
const memory = new Map(read());

const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify([...memory].slice(-LIMIT)));
  } catch {
    // Storage is off or full: drafts still last until the page closes
  }
};

export const drafts = {
  get: (id) => memory.get(String(id)),
  set: (id, draft) => {
    memory.delete(String(id)); // so the newest is last
    memory.set(String(id), draft);
    store();
  },
  delete: (id) => {
    memory.delete(String(id));
    store();
  },
};
