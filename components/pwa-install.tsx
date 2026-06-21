'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

const INSTALL_PROMPT_DISMISSED_KEY = 'pwa-install-dismissed';
const DISMISS_DURATION = 24 * 60 * 60 * 1000;

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function isInStandaloneMode() {
  return Boolean((window.navigator as any).standalone) || window.matchMedia('(display-mode: standalone)').matches;
}

export function PWAInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIOSInstall, setShowIOSInstall] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const iosInstructions = useMemo(
    () =>
      isIosDevice() && !isInStandaloneMode(),
    []
  );

  useEffect(() => {
    const savedDismissal = window.localStorage.getItem(INSTALL_PROMPT_DISMISSED_KEY);
    if (savedDismissal) {
      const expiry = Number(savedDismissal);
      if (!Number.isNaN(expiry) && Date.now() < expiry) {
        setIsDismissed(true);
      }
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
      setShowIOSInstall(false);
    };

    const handleAppInstalled = () => {
      if (!isInstalled) {
        toast({
          title: 'App installed',
          description: 'Cricket Live Scorer is now available on your home screen.',
        });
      }
      window.localStorage.removeItem(INSTALL_PROMPT_DISMISSED_KEY);
      setIsInstalled(true);
      setPromptEvent(null);
      setShowIOSInstall(false);
      setIsDismissed(false);
    };

    const handleDOMContentLoaded = () => {
      if (iosInstructions) {
        setShowIOSInstall(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('DOMContentLoaded', handleDOMContentLoaded);

    if (iosInstructions) {
      setShowIOSInstall(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('DOMContentLoaded', handleDOMContentLoaded);
    };
  }, [iosInstructions, isInstalled]);

  const installApp = async () => {
    if (!promptEvent) {
      return;
    }

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;

    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
      window.localStorage.removeItem(INSTALL_PROMPT_DISMISSED_KEY);
    }

    setPromptEvent(null);
  };

  const dismissInstallPrompt = () => {
    const expiry = Date.now() + DISMISS_DURATION;
    window.localStorage.setItem(INSTALL_PROMPT_DISMISSED_KEY, expiry.toString());
    setIsDismissed(true);
  };

  const dismissIOSInstall = () => {
    setShowIOSInstall(false);
  };

  if (isInstalled) {
    return null;
  }

  if (promptEvent && !isDismissed) {
    return (
      <div className="sticky top-14 z-40 mx-4 mb-4 rounded-3xl border border-emerald-500/30 bg-emerald-950/95 p-4 text-white shadow-lg shadow-emerald-950/20 backdrop-blur-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">Install available</p>
            <p className="mt-1 text-sm text-foreground/90">
              Add Cricket Live Scorer to your home screen for faster access and offline support.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={installApp}>
              Install
            </Button>
            <Button variant="ghost" onClick={dismissInstallPrompt}>
              Remind me later
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (showIOSInstall) {
    return (
      <div className="mx-4 mb-4 rounded-3xl border border-slate-500/20 bg-slate-950/80 p-4 text-white shadow-lg shadow-slate-950/20">
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Install on iOS</p>
            <p className="mt-1 text-sm text-foreground/80">
              Open Safari, tap the Share icon, then choose "Add to Home Screen" to install Cricket Live Scorer as an app.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={dismissIOSInstall}>
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
