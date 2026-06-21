'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from '@/lib/context';
import { TopHeader } from '@/components/navigation';
import { Button } from '@/components/ui/button';
import pkg from '@/package.json';
import { exportDatabase, importDatabase } from '@/lib/db';
import { toast } from '@/hooks/use-toast';


interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function getStandaloneStatus() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

export function SettingsClient() {
  const { settings, theme, toggleTheme } = useApp();
  const version = pkg.version || '0.1.0';
  const [isOnline, setIsOnline] = useState(true);
  const [isInstalled, setIsInstalled] = useState(false);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [mounted, setMounted] = useState(false);

  const handleExport = async () => {
    try {
      const dataStr = await exportDatabase();
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const exportFileDefaultName = `cricket_live_scorer_backup_${new Date().toISOString().split('T')[0]}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      toast({
        title: 'Export successful',
        description: 'Your backup file has been downloaded.',
      });
    } catch (err) {
      console.error('Failed to export data', err);
      toast({
        title: 'Export failed',
        description: 'An error occurred while exporting your data.',
        variant: 'destructive',
      });
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const confirmImport = window.confirm(
      'Are you sure you want to import this backup? This will OVERWRITE and delete all current matches, teams, and tournament data on this device.'
    );

    if (!confirmImport) {
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonStr = e.target?.result as string;
        await importDatabase(jsonStr);
        toast({
          title: 'Import successful',
          description: 'Your local database was successfully restored.',
        });
        window.location.reload();
      } catch (err) {
        console.error('Failed to import database', err);
        toast({
          title: 'Import failed',
          description: 'The backup file is invalid or corrupted.',
          variant: 'destructive',
        });
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    setMounted(true);
    setIsOnline(navigator.onLine);
    setIsInstalled(getStandaloneStatus());

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleVisibility = () => setIsInstalled(getStandaloneStatus());
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => setIsInstalled(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!promptEvent) return;

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;

    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }

    setPromptEvent(null);
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background">
        <TopHeader title="Settings" showBack />
        <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm animate-pulse h-24" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Settings" showBack />

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-2">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">App Version</p>
            <p className="text-lg font-semibold">{version}</p>
            <p className="text-sm leading-7 text-muted-foreground">
              Cricket Live Scorer is a local-first PWA that stores data on your device and works offline.
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-border bg-background p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Network status</p>
              <p className={`mt-2 text-lg font-semibold ${isOnline ? 'text-emerald-400' : 'text-destructive'}`}>
                {isOnline ? 'Online' : 'Offline'}
              </p>
              <p className="mt-1 text-sm leading-7 text-muted-foreground">
                Your device is currently {isOnline ? 'connected' : 'disconnected'} from the internet.
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-background p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Install status</p>
              <p className={`mt-2 text-lg font-semibold ${isInstalled ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isInstalled ? 'Installed' : 'Not installed'}
              </p>
              <p className="mt-1 text-sm leading-7 text-muted-foreground">
                {isInstalled
                  ? 'Cricket Live Scorer is running as an installed app.'
                  : 'Install it to your home screen for a more native experience.'}
              </p>
              {!isInstalled && promptEvent && (
                <div className="mt-4">
                  <Button variant="secondary" onClick={installApp}>
                    Install app
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Theme</p>
              <p className="text-lg font-semibold capitalize">{theme}</p>
            </div>
            <Button variant="secondary" onClick={toggleTheme}>
              Switch to {theme === 'dark' ? 'light' : 'dark'} mode
            </Button>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold">Useful links</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/about" className="rounded-3xl border border-border bg-background p-4 text-sm transition hover:bg-secondary/80">
              About the app
            </Link>
            <Link href="/legal" className="rounded-3xl border border-border bg-background p-4 text-sm transition hover:bg-secondary/80">
              Legal center
            </Link>
            <Link href="/privacy-policy" className="rounded-3xl border border-border bg-background p-4 text-sm transition hover:bg-secondary/80">
              Privacy policy
            </Link>
            <Link href="/terms-and-conditions" className="rounded-3xl border border-border bg-background p-4 text-sm transition hover:bg-secondary/80">
              Terms & conditions
            </Link>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Data storage</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              Your app data is saved locally in IndexedDB and is only accessible on this device. Clearing browser data will remove stored tournaments, teams, and scores.
            </p>
            <p className="text-sm leading-7 text-muted-foreground">
              Current database mode: <span className="font-semibold">local-only</span>.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button onClick={handleExport} className="flex-1">
              Backup Data (Export JSON)
            </Button>
            <div className="flex-1 relative">
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                id="db-import-input"
              />
              <Button variant="secondary" className="w-full">
                Restore Data (Import JSON)
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
