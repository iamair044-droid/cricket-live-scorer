import { TopHeader } from '@/components/navigation'

export const metadata = {
  title: 'Terms & Conditions | Cricket Live Scorer',
  description: 'Terms and conditions for using the Cricket Live Scorer app.',
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Terms & Conditions" showBack />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Welcome to Cricket Live Scorer</h2>
          <p className="text-sm leading-7 text-muted-foreground">
            These terms and conditions govern your use of Cricket Live Scorer. By using the app, you agree to the terms described here.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Use of the app</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            Cricket Live Scorer is provided for personal and organizational use to manage cricket tournaments, teams, and match scoring. You are responsible for the accuracy of the data you enter.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Local data storage</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            The app stores data locally on your device using IndexedDB. We do not provide a cloud backup system, so please make sure to keep your device and browser data safe.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">No warranties</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            The app is provided "as is" without warranties of any kind. We are not liable for any errors, data loss, or other damages arising from the use of the app.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">Modifications</h3>
          <p className="text-sm leading-7 text-muted-foreground">
            We may update these terms at any time. Continued use of the app after changes means you accept the updated terms.
          </p>
        </section>
      </main>
    </div>
  )
}
