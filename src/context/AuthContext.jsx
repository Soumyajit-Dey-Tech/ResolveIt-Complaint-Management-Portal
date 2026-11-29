import { createContext, useContext, useState, useEffect } from 'react';
import { api, saveToken, clearToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('resolveit_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me').then(d => setUser(d.user)).catch(() => clearToken()).finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const d = await api.post('/auth/login', { email, password });
    saveToken(d.token);
    setUser(d.user);
    return d.user;
  };

  const register = async (name, email, password) => {
    const d = await api.post('/auth/register', { name, email, password });
    saveToken(d.token);
    setUser(d.user);
    return d.user;
  };

  const logout = () => { clearToken(); setUser(null); };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }