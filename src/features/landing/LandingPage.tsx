import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden pt-10 md:pt-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,_var(--hero-glow),_transparent_70%)] blur-2xl"
        />
        <h1 className="font-display text-5xl font-semibold tracking-tight text-[var(--foreground)] md:text-6xl">
          System Design Assessment
        </h1>
        <p className="mt-4 max-w-2xl text-xl font-medium text-[var(--muted)] md:text-2xl">
          Adaptive self-check across a structured curriculum — server-side scoring, no AI grading.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/assessment"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-foreground)] transition-transform hover:opacity-90 active:scale-[0.98]"
          >
            Start assessment
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            to="/auth"
            className="inline-flex h-11 items-center justify-center rounded-md border border-[var(--border)] px-5 text-sm font-medium transition-colors hover:bg-[var(--hover)]"
          >
            Sign in
          </Link>
        </div>
      </section>

      <section className="mt-20 grid gap-10 border-t border-[var(--border)]/80 pt-12 md:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">What</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            14 concept groups and 53 subconcepts, adaptive L1→L3 questions, mastery and confidence as separate metrics.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Who</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Engineers preparing for System Design interviews or auditing fundamentals mid-career.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold">How</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Pick Quick / Comprehensive / Custom and a target level. Answers are recorded; mid-flow
            feedback stays score-only.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Results</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Strengths, weaknesses, insufficient-evidence callouts, and a derived study guide you can
            export or print.
          </p>
        </div>
      </section>
    </>
  )
}
