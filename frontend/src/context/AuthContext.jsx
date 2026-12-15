import { useCallback, useEffect, useState } from 'react';
import { requestMessage, sessionOutcome } from '../services/outcomes';
import { authApi, setUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../services/api';

import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const [restoreError, setRestoreError] = useState('');
  const [attempt, setAttempt] = useState(0);
  function retrySession() {
    setLoading(true);
    setRestoreError('');
    setAttempt(value => value + 1);
  }

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setRestoreError('');
    setLoading(false);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const syncLogout = event => {
      if (event.key === TOKEN_STORAGE_KEY || event.key === null) window.location.reload();
    };
    window.addEventListener('storage', syncLogout);
    setUnauthorizedHandler(logout);
    return () => {
      window.removeEventListener('storage', syncLogout);
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!stored) return;
    const controller = new AbortController();
    const outcome = error => sessionOutcome(stored, localStorage.getItem(TOKEN_STORAGE_KEY), error);
    authApi.me(controller.signal).then(data => {
      if (controller.signal.aborted || outcome() !== 'verified') return;
      if (!data?.user?.id) throw new Error('Missing account');
      setUser(data.user);
      setToken(stored);
      setLoading(false);
    }).catch(error => {
      if (controller.signal.aborted || outcome(error) === 'ignore') return;
      if (outcome(error) === 'logout') return logout();
      setRestoreError(requestMessage(error, 'Could not verify your session.'));
      setLoading(false);
    });
    return () => controller.abort();
  }, [attempt, logout]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setRestoreError('');
    setLoading(false);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setRestoreError('');
    setLoading(false);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const value = {
    user,
    token,
    loading, restoreError, retrySession,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

