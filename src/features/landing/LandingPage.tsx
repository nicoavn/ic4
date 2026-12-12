import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function LandingPage() {
  return (
    <section className="pt-10 md:pt-16">
      <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
        Adaptive self-assessment
      </p>
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-[var(--foreground)] md:text-5xl">
        System Design Assessment
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-[var(--muted)]">
        Measure concept mastery across a structured System Design curriculum. Server-side scoring,
        no AI grading, and a study guide derived from your results.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/assessment"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] hover:opacity-90"
        >
          Start assessment
          <ArrowRight className="size-4" aria-hidden />
        </Link>
        <Link
          to="/auth"
          className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--border)] px-4 text-sm font-medium hover:bg-black/5"
        >
          Sign in to save progress
        </Link>
      </div>
      <p className="mt-10 text-sm text-[var(--muted)]">
        Scaffold only — Stage 0–1. Product flows land in later stages.
      </p>
    </section>
  )
}
