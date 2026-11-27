import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('shelfsense_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('shelfsense_token');
      if (storedToken) {
        try {
          const res = await authService.getMe();
          const userData = res.data.data;
          setUser(userData);
          setToken(storedToken);
          localStorage.setItem('shelfsense_user', JSON.stringify(userData));
        } catch (error) {
          localStorage.removeItem('shelfsense_token');
          localStorage.removeItem('shelfsense_user');
          setUser(null);
          setToken(null);
        }
      } else {
        setUser(null);
        setToken(null);
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    const { token: newToken, ...userData } = res.data.data;
    localStorage.setItem('shelfsense_token', newToken);
    localStorage.setItem('shelfsense_user', JSON.stringify(userData));
    setUser(userData);
    setToken(newToken);
    return userData;
  };

  const register = async (formData) => {
    const res = await authService.register(formData);
    const { token: newToken, ...userData } = res.data.data;
    localStorage.setItem('shelfsense_token', newToken);
    localStorage.setItem('shelfsense_user', JSON.stringify(userData));
    setUser(userData);
    setToken(newToken);
    return userData;
  };

  const logout = async () => {
    try {
      await authService.logout?.();
    } catch {}
    localStorage.removeItem('shelfsense_token');
    localStorage.removeItem('shelfsense_user');
    setUser(null);
    setToken(null);
    toast.success('Logged out successfully!');
  };

  const refreshUser = async () => {
    try {
      const res = await authService.getMe();
      const userData = res.data.data;
      localStorage.setItem('shelfsense_user', JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch {
      logout();
    }
  };

  const value = {
    user,
    currentUser: user,
    token,
    setUser,
    loading,
    login,
    register,
    logout,
    refreshUser,
    isAuthenticated: !!user,
    isCustomer: user?.role === 'CUSTOMER' || user?.role === 'customer',
    isRetailer: user?.role === 'RETAILER' || user?.role === 'retailer',
    isAdmin: user?.role === 'ADMIN' || user?.role === 'admin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
