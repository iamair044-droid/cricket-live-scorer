import { TopHeader } from '@/components/navigation'

export const metadata = {
  title: 'Privacy Policy | Cricket Live Scorer',
  description: 'Privacy policy for Cricket Live Scorer, including local storage and data handling details.',
}

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Privacy Policy" showBack />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Your privacy matters</h2>
          <p className="text-sm leading-7 text-muted-foreground">
            Cricket Live Scorer is built as a local-first scoring app. All app data is stored on your device using IndexedDB and is not shared with third parties unless you explicitly choose to export or share it.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">What we collect</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            The app only stores the data you create inside the app: tournaments, teams, players, matches, scores, and settings. We do not collect, transmit, or store your personal information on a remote server.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-muted-foreground">
            <li>Team and tournament details</li>
            <li>Match scores and statistics</li>
            <li>Player names, roles, and match events</li>
            <li>App settings and preferences</li>
          </ul>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Local storage</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            Data is stored locally using your browser's IndexedDB database. This means the app works offline and keeps your scorecards on the device. Clearing browser/app data will remove this stored information.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Third-party services</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            This app does not integrate with external analytics or cloud services by default. Any export or sharing feature you use is handled directly on your device.
          </p>
        </section>
      </main>
    </div>
  )
}
