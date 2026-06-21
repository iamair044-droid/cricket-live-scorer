import Link from 'next/link'

export function LegalFooter() {
  return (
    <footer className="border-t border-border bg-background/80 px-4 py-4 text-center text-sm text-muted-foreground">
      <div className="max-w-lg mx-auto space-y-2">
        <p>
          Cricket Live Scorer is a local-first app for managing cricket tournaments, teams, matches, and scores directly on your device.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
          <Link href="/about" className="text-primary hover:underline">
            About
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/legal" className="text-primary hover:underline">
            Legal Center
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/privacy-policy" className="text-primary hover:underline">
            Privacy Policy
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/terms-and-conditions" className="text-primary hover:underline">
            Terms & Conditions
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/cookie-policy" className="text-primary hover:underline">
            Cookie Policy
          </Link>
        </div>
      </div>
    </footer>
  )
}
