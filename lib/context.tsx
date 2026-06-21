'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { db, initializeSettings, type AppSettings, type User } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';

interface AppContextType {
  settings: AppSettings | null;
  currentUser: User | null;
  isLoading: boolean;
  setCurrentUser: (user: User | null) => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [fallbackUser, setFallbackUser] = useState<User | null>(null);
  
  const settings = useLiveQuery(() => db.settings.get('default'));
  const currentUser = useLiveQuery(async () => {
    const s = await db.settings.get('default');
    if (s?.currentUserId) {
      return db.users.get(s.currentUserId);
    }
    return null;
  }, [settings?.currentUserId]);

  useEffect(() => {
    async function init() {
      try {
        const initializedSettings = await initializeSettings();
        if (initializedSettings.currentUserId) {
          const user = await db.users.get(initializedSettings.currentUserId);
          setFallbackUser(user ?? null);
        }
      } catch (error) {
        console.error('Failed to initialize app settings:', error);
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (settings && typeof window !== 'undefined') {
      const effectiveTheme = settings.theme === 'system' 
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : settings.theme;
      setTheme(effectiveTheme);
      document.documentElement.classList.toggle('dark', effectiveTheme === 'dark');
    }
  }, [settings?.theme]);

  const setCurrentUser = useCallback(async (user: User | null) => {
    await db.settings.update('default', { currentUserId: user?.id || undefined });
  }, []);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    await db.settings.update('default', updates);
  }, []);

  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    db.settings.update('default', { theme: newTheme });
  }, [theme]);

  return (
    <AppContext.Provider
      value={{
        settings: settings ?? null,
        currentUser: currentUser ?? fallbackUser,
        isLoading,
        setCurrentUser,
        updateSettings,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
