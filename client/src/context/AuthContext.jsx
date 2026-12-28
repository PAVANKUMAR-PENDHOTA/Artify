import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

function readStoredUser() {
  try { return JSON.parse(localStorage.getItem('artify_user') || 'null'); }
  catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(false);

  const applySession = useCallback((payload) => {
    localStorage.setItem('artify_token', payload.token);
    localStorage.setItem('artify_user', JSON.stringify(payload.user));
    setUser(payload.user);
    return payload.user;
  }, []);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', credentials);
      return applySession(data);
    } finally { setLoading(false); }
  }, [applySession]);

  const register = useCallback(async (details) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', details);
      return applySession(data);
    } finally { setLoading(false); }
  }, [applySession]);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('artify_token')) return null;
    const { data } = await api.get('/auth/me');
    localStorage.setItem('artify_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('artify_token');
    localStorage.removeItem('artify_user');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshUser }), [user, loading, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
