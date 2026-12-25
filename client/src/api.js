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
export const setToken = (value) => { token = value; };
export const setOnLoggedOut = (callback) => { onLoggedOut = callback; };

export async function api(path, { method = 'GET', body } = {}) {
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
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    let current = true;
    api(path).then(
      (data) => current && setState({ path, data, error: null }),
      (err) => current && setState({ path, data: null, error: err.message })
    );
    return () => {
      current = false;
    };
  }, [path, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const fresh = state.path === path;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, reload };
}
