import Link from 'next/link'
import { TopHeader } from '@/components/navigation'

export const metadata = {
  title: 'Legal | Cricket Live Scorer',
  description: 'Legal center for Cricket Live Scorer, including privacy policy, terms, and cookie policy.',
}

export default function LegalLandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopHeader title="Legal Center" showBack />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold">Legal Center</h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Here you can find all legal information for Cricket Live Scorer, including privacy practices, terms of use, and cookie details.
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-4">
          <Link href="/about" className="rounded-3xl border border-border bg-card p-5 text-sm shadow-sm transition hover:-translate-y-1 hover:bg-secondary/80">
            <h2 className="font-semibold">About</h2>
            <p className="mt-2 text-muted-foreground">View app version, features, and developer contact details.</p>
          </Link>

          <Link href="/privacy-policy" className="rounded-3xl border border-border bg-card p-5 text-sm shadow-sm transition hover:-translate-y-1 hover:bg-secondary/80">
            <h2 className="font-semibold">Privacy Policy</h2>
            <p className="mt-2 text-muted-foreground">Learn how local data is stored and protected.</p>
          </Link>

          <Link href="/terms-and-conditions" className="rounded-3xl border border-border bg-card p-5 text-sm shadow-sm transition hover:-translate-y-1 hover:bg-secondary/80">
            <h2 className="font-semibold">Terms & Conditions</h2>
            <p className="mt-2 text-muted-foreground">Review the rules for using the app.</p>
          </Link>

          <Link href="/cookie-policy" className="rounded-3xl border border-border bg-card p-5 text-sm shadow-sm transition hover:-translate-y-1 hover:bg-secondary/80">
            <h2 className="font-semibold">Cookie Policy</h2>
            <p className="mt-2 text-muted-foreground">Understand how this app handles cookies and local storage.</p>
          </Link>
        </section>
      </main>
    </div>
  )
}
