import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { changePasswordRequest, loginRequest, logoutRequest, registerRequest } from '../api/authApi.js';
import { refreshSession, setAccessToken, setSessionExpiredHandler } from '../api/axiosClient.js';

export const AuthContext = createContext(null);

/*
 * status is one of:
 *   'loading'        - checking whether we already have a session
 *   'authenticated'  - logged in, `user` is filled in
 *   'anonymous'      - not logged in
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  // On first load (or page refresh) the in-memory access token is gone, but
  // the refresh cookie may still be valid. Ask the backend for a new session.
  useEffect(() => {
    let cancelled = false;

    refreshSession()
      .then((data) => {
        if (cancelled) return;
        setUser(data.user);
        setStatus('authenticated');
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setStatus('anonymous');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // axios calls this if a request fails and the session can't be renewed
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setAccessToken(null);
      setUser(null);
      setStatus('anonymous');
    });
    return () => setSessionExpiredHandler(null);
  }, []);

  const startSession = useCallback((data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const login = useCallback(
    async (email, password) => startSession(await loginRequest(email, password)),
    [startSession]
  );

  const register = useCallback(
    async (details) => startSession(await registerRequest(details)),
    [startSession]
  );

    // The backend ends all old sessions, so we switch to the new one it returns
    const changePassword = useCallback(
      async (currentPassword, newPassword) =>
        startSession(await changePasswordRequest({ currentPassword, newPassword })),
      [startSession]
    );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Even if the server can't be reached we still log out locally
    }
    setAccessToken(null);
    setUser(null);
    setStatus('anonymous');
  }, []);

    const value = useMemo(
      () => ({ user, status, login, register, changePassword, logout }),
      [user, status, login, register, changePassword, logout]
    );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}