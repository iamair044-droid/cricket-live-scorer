'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/lib/context';
import { Dashboard } from '@/components/dashboard';
import { BottomNav, TopHeader, SettingsButton } from '@/components/navigation';
import { PWAInstallPrompt } from '@/components/pwa-install';
import { Spinner } from '@/components/ui/spinner';

export default function HomePage() {
  const { isLoading } = useApp();
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false);
      return;
    }

    const timeout = window.setTimeout(() => setShowLoading(false), 1500);
    return () => window.clearTimeout(timeout);
  }, [isLoading]);

  if (showLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Cricket Live Scorer" rightAction={<SettingsButton />} />
      <main className="max-w-lg mx-auto">
        <PWAInstallPrompt />
        <Dashboard />
      </main>
      <BottomNav />
    </div>
  );
}
