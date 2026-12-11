import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('vellum_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('vellum_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('vellum_token', data.token);
    setUser(data.user);
    return data;
  };

  const register = async ({ name, email, password, bio }) => {
    const { data } = await api.post('/auth/register', { name, email, password, bio });
    localStorage.setItem('vellum_token', data.token);
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('vellum_token');
    setUser(null);
  };

  const toggleFavoriteLocal = (bookId, isFavorite) => {
    setUser((prev) => {
      if (!prev) return prev;
      const current = prev.favoriteBooks || [];
      const updated = isFavorite
        ? Array.from(new Set([...current, bookId]))
        : current.filter((id) => id !== bookId);
      return { ...prev, favoriteBooks: updated };
    });
  };

  const markBookPurchasedLocal = (bookId, purchasedBooks) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = Array.isArray(purchasedBooks)
        ? purchasedBooks
        : Array.from(new Set([...(prev.purchasedBooks || []), bookId]));
      return { ...prev, purchasedBooks: updated };
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadUser,
        toggleFavoriteLocal,
        markBookPurchasedLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
