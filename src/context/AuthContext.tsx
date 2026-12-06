import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchNotifications,
  getCurrentSessionUser,
  loginAsDemoRole,
  loginWithEmail,
  logoutUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/dataService';
import { getDemoSessionUserId } from '../services/demoStore';
import type { AppNotification, Profile, UserRole } from '../types/database';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  isDemoSession: boolean;
  notifications: AppNotification[];
  unreadCount: number;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  login: (email: string, password: string) => Promise<Profile>;
  loginDemo: (role: UserRole) => Promise<Profile>;
  logout: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const isDemoSession = Boolean(getDemoSessionUserId()) || !isSupabaseConfigured;

  const refreshNotifications = useCallback(async (targetUserId?: string) => {
    const uid = targetUserId ?? user?.id;
    if (!uid) {
      setNotifications([]);
      return;
    }
    const list = await fetchNotifications(uid);
    setNotifications(list);
  }, [user?.id]);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await getCurrentSessionUser();
      setUser(profile);
      if (profile) {
        const list = await fetchNotifications(profile.id);
        setNotifications(list);
      } else {
        setNotifications([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange(() => {
        if (!getDemoSessionUserId()) {
          refreshUser();
        }
      });
      return () => sub.subscription.unsubscribe();
    }
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const profile = await loginWithEmail(email, password);
    setUser(profile);
    await refreshNotifications(profile.id);
    return profile;
  };

  const loginDemo = async (role: UserRole) => {
    const profile = await loginAsDemoRole(role);
    setUser(profile);
    await refreshNotifications(profile.id);
    return profile;
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setNotifications([]);
  };

  const markRead = async (id: string) => {
    if (!user) return;
    await markNotificationRead(id, user.id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const markAllRead = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoSession,
        notifications,
        unreadCount,
        refreshUser,
        refreshNotifications: () => refreshNotifications(),
        login,
        loginDemo,
        logout,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
