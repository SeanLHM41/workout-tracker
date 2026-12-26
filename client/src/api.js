import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

// In development the API runs on port 3000 of the same machine.
// For the live site, set EXPO_PUBLIC_API_URL before building.
const BASE =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ??
  (Platform.OS === 'web' && typeof window !== 'undefined'
    ? `http://${window.location.hostname}:3000`
    : 'http://localhost:3000');

let token = null;
let onLoggedOut = () => {};
export const setToken = (value) => { token = value; forgetData(); };
export const setOnLoggedOut = (callback) => { onLoggedOut = callback; };

// The last answer for each path, so going back to a screen shows it at once while a new copy loads.
// Any save empties it, so a screen never shows what was there before your change.
let answers = new Map();
let loading = new Map(); // requests still running, so two screens can share one
const forgetData = () => { answers = new Map(); loading = new Map(); };

export async function api(path, options) {
  if (!options?.method || options.method === 'GET') return request(path, options);
  forgetData();
  try {
    return await request(path, options);
  } finally {
    forgetData(); // anything loaded during the save may be out of date too
  }
}

const load = (path) => {
  if (loading.has(path)) return loading.get(path);
  const [into, running] = [answers, loading]; // a save swaps these, so an old answer can't come back
  const job = request(path).then(
    (data) => { into.set(path, data); return data; },
    (err) => { if (err.status === 404) into.delete(path); throw err; }
  ).finally(() => running.delete(path));
  running.set(path, job);
  return job;
};

// Starts loading something a screen is about to need. The screen shows the error if it fails.
export const preload = (path) => { load(path).catch(() => {}); };

async function request(path, { method = 'GET', body } = {}) {
  const sentToken = token;
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Is it running?");
  }
  if (res.status === 204) return null;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Our login ran out or was ended somewhere else, so go back to the login screen
    if (res.status === 401 && sentToken && sentToken === token) onLoggedOut();
    const err = new Error(json.error ?? `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return json.data;
}

// Loads a path when the screen opens or the path changes. A null path loads nothing.
// If it was loaded before, that copy shows until the new one arrives.
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    let current = true;
    load(path).then(
      (data) => current && setState({ path, data, error: null }),
      (err) => current && setState({ path, data: answers.get(path) ?? null, error: err.message })
    );
    return () => {
      current = false;
    };
  }, [path, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const fresh = state.path === path;
  return { data: fresh ? state.data : answers.get(path) ?? null, error: fresh ? state.error : null, reload };
}
