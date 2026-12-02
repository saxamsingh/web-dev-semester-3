import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('monetra_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setCategories(data.categories || []);
    } catch {
      localStorage.removeItem('monetra_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const establishSession = async (token, userData) => {
    localStorage.setItem('monetra_token', token);
    setUser(userData);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setCategories(data.categories || []);
    } catch {
      // Keep userData already returned from auth response
    }
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    await establishSession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    await establishSession(data.token, data.user);
    return data.user;
  };

  const demoLogin = async (role = 'user') => {
    const { data } = await api.post('/auth/demo', { role });
    await establishSession(data.token, data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless of network response
    }
    localStorage.removeItem('monetra_token');
    setUser(null);
    setCategories([]);
  };

  const refreshProfile = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    setCategories(data.categories || []);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        categories,
        loading,
        login,
        register,
        demoLogin,
        logout,
        refreshProfile,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
