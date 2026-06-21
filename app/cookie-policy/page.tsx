import { TopHeader } from '@/components/navigation'

export const metadata = {
  title: 'Cookie Policy | Cricket Live Scorer',
  description: 'Cookie policy for Cricket Live Scorer, including local storage and app usage details.',
}

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Cookie Policy" showBack />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Cookie Policy</h2>
          <p className="text-sm leading-7 text-muted-foreground">
            Cricket Live Scorer is a local-first web app. It does not use browser cookies for user tracking or authentication by default.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Local storage use</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            Data is stored on your device using IndexedDB rather than cookies. This includes tournaments, teams, players, matches, scores, and app preferences.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">No tracking cookies</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            This app does not install or use tracking cookies. If you use any third-party browser extensions or tools, those may operate independently of the app.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Third-party integrations</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            No third-party analytics or advertising cookies are used by Cricket Live Scorer. Any data sharing is only done if you explicitly export or share information from the app.
          </p>
        </section>
      </main>
    </div>
  )
}
