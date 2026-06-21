import { TopHeader } from '@/components/navigation'

export const metadata = {
  title: 'About | Cricket Live Scorer',
  description: 'About Cricket Live Scorer, including app version, features, and developer contact details.',
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="About" showBack />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold">Cricket Live Scorer</h1>
          <p className="text-sm leading-7 text-muted-foreground">
            Cricket Live Scorer is a local-first Progressive Web App for managing cricket tournaments, teams, match scoring, and analytics entirely on your device.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Version</p>
              <p className="mt-2 text-lg font-semibold">v0.1.0</p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Platform</p>
              <p className="mt-2 text-lg font-semibold">PWA for iOS, Android, and desktop browsers</p>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Features</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
            <li>Local IndexedDB storage for tournaments, teams, players, matches, and scorecards</li>
            <li>Offline support with installable PWA experience</li>
            <li>Match status tracking, scoring, and live scorecards</li>
            <li>Privacy-first app design with no remote data collection</li>
          </ul>
        </section>

        <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Developer</h2>
          <p className="text-sm leading-7 text-muted-foreground">
            Built for cricket clubs, academies, and scoring teams who need a fast, offline-first match scoring tool.
          </p>
          <div className="space-y-2 text-sm leading-7 text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">Contact:</span> ali.imam@example.com
            </p>
            <p>
              <span className="font-semibold text-foreground">Website:</span> <a href="https://example.com" className="text-primary hover:underline">example.com</a>
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
