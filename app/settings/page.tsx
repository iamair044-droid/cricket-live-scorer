import type { Metadata } from 'next';
import { SettingsClient } from './settings-client';

export const metadata: Metadata = {
  title: 'Settings | Cricket Live Scorer',
  description: 'App settings and version information for Cricket Live Scorer.',
};

export default function SettingsPage() {
  return <SettingsClient />;
}
