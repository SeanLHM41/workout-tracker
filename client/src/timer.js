import { useEffect, useState, useSyncExternalStore } from 'react';

// Counts up from 0. It lives outside the screens, so it keeps going while you're on another tab.
// It remembers when it started rather than counting, so a locked phone or a reload can't slow it.
const KEY = 'workout-log-timer';
const FORGOTTEN = 6 * 60 * 60 * 1000; // left running this long: start fresh next time

// from: when it was started, or null while stopped. kept: milliseconds from before the last stop.
const ZERO = { from: null, kept: 0 };

const load = () => {
  try {
    const { from, kept } = JSON.parse(localStorage.getItem(KEY));
    if (!Number.isFinite(kept) || (from && Date.now() - from > FORGOTTEN)) return ZERO;
    return { from: from || null, kept };
  } catch {
    return ZERO; // nothing saved, or no storage here (the phone app)
  }
};

let state = load();
const listeners = new Set();

const elapsed = () => state.kept + (state.from ? Math.max(0, Date.now() - state.from) : 0);

const update = (next) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Not remembered after closing the page, but still works
  }
  listeners.forEach((tell) => tell());
};

export const startTimer = () => update({ ...state, from: Date.now() }); // carries on if it was stopped
export const stopTimer = () => update({ from: null, kept: elapsed() });
export const resetTimer = () => update(ZERO);

const subscribe = (tell) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};

export function useTimer() {
  const now = useSyncExternalStore(subscribe, () => state, () => state);
  const [, redraw] = useState(0);
  const running = now.from != null;
  useEffect(() => {
    if (!running) return;
    // Redraws once a second, just as the number changes
    let next;
    const tick = () => {
      redraw((n) => n + 1);
      next = setTimeout(tick, 1000 - (elapsed() % 1000) + 5);
    };
    tick();
    return () => clearTimeout(next);
  }, [running, now]);
  return { running, seconds: Math.floor(elapsed() / 1000), started: running || now.kept > 0 };
}
