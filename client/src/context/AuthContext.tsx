import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import type { AuthUser, CollegeItem, NotificationItem } from '../types';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  colleges: CollegeItem[];
  collegesLoading: boolean;
  collegesError: string | null;
  refreshColleges: () => Promise<void>;
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  toasts: ToastMessage[];
  pushToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: Record<string, any>) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [collegesLoading, setCollegesLoading] = useState(true);
  const [collegesError, setCollegesError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshColleges = useCallback(async () => {
    setCollegesLoading(true);
    setCollegesError(null);
    try {
      const data = await apiRequest<{ colleges: CollegeItem[] }>('/auth/colleges');
      setColleges(data.colleges);
    } catch (error) {
      setCollegesError(error instanceof Error ? error.message : 'Could not load colleges.');
    } finally {
      setCollegesLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const data = await apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore if signed out
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: AuthUser }>('/auth/me');
      setUser(data.user);
      await refreshNotifications();
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    void refreshColleges();
    refreshUser();
  }, [refreshColleges, refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    await refreshUser();
    return data.user;
  };

  const register = async (payload: Record<string, any>) => {
    const data = await apiRequest<{ token: string; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    await refreshUser();
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const markNotificationRead = async (id?: string) => {
    if (id) {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    } else {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
    }
    await refreshNotifications();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        colleges,
        collegesLoading,
        collegesError,
        refreshColleges,
        notifications,
        unreadCount,
        loading,
        toasts,
        pushToast,
        login,
        register,
        logout,
        refreshUser,
        refreshNotifications,
        markNotificationRead,
      }}
    >
      {children}
      {/* Global Toast Stack */}
      <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 sm:bottom-5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-xl border-2 px-4 py-3 text-sm font-semibold shadow-lg transition-all ${
              t.type === 'error'
                ? 'border-[#F05D43] bg-[#FFF1EE] text-[#9A2B17]'
                : t.type === 'info'
                  ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#312E81]'
                  : 'border-[#0E9F87] bg-[#ECFDF9] text-[#065F4F]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                t.type === 'error' ? 'bg-[#F05D43]' : t.type === 'info' ? 'bg-[#4F46E5]' : 'bg-[#0E9F87]'
              }`}
            />
            {t.text}
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
