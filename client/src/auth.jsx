import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, preload, setToken, setOnLoggedOut } from './api';
import { clearToken, loadToken, saveToken } from './tokenStore';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// status: 'loading' | 'in' | 'out' | 'error' (logged in before, but the server can't be reached)
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, error: null });

  const forget = useCallback(async () => {
    setToken(null);
    setState({ status: 'out', user: null, error: null });
    await clearToken();
  }, []);

  const restore = useCallback(async () => {
    setState({ status: 'loading', user: null, error: null });
    try {
      const token = await loadToken();
      if (!token) return setState({ status: 'out', user: null, error: null });
      setToken(token);
      // Today needs these, so get them while the login is being checked
      preload('/workouts');
      preload('/exercises/personal-bests');
      const user = await api('/auth/me');
      setState({ status: 'in', user, error: null });
    } catch (err) {
      // An expired login has already been handled by forget()
      if (err.status !== 401) setState({ status: 'error', user: null, error: err.message });
    }
  }, []);

  useEffect(() => {
    setOnLoggedOut(forget);
    restore();
  }, [forget, restore]);

  const enter = useCallback(async (path, body) => {
    const { token, user } = await api(path, { method: 'POST', body });
    setToken(token);
    await saveToken(token);
    setState({ status: 'in', user, error: null });
  }, []);
  const login = useCallback((username, password) => enter('/auth/login', { username, password }), [enter]);
  const register = useCallback((username, password, invite) => enter('/auth/register', { username, password, invite }), [enter]);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {}); // still log out here if the server is down
    await forget();
  }, [forget]);

  const value = useMemo(() => ({ ...state, login, register, logout, restore }), [state, login, register, logout, restore]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
